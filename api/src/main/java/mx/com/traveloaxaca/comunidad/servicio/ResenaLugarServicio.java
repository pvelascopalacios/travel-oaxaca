package mx.com.traveloaxaca.comunidad.servicio;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import mx.com.traveloaxaca.comun.api.Pagina;
import mx.com.traveloaxaca.comun.error.BusinessException;
import mx.com.traveloaxaca.comunidad.dto.ComunidadDtos.CalificacionDto;
import mx.com.traveloaxaca.comunidad.dto.ComunidadDtos.FotoResenaDto;
import mx.com.traveloaxaca.comunidad.dto.ComunidadDtos.ResenaDto;
import mx.com.traveloaxaca.comunidad.dto.ComunidadDtos.ResenaEntradaDto;
import mx.com.traveloaxaca.comunidad.dto.ComunidadDtos.ResenasPublicasDto;
import mx.com.traveloaxaca.comunidad.dto.ComunidadLugarDtos.FotoLugarDto;
import mx.com.traveloaxaca.comunidad.dto.ComunidadLugarDtos.MiFotoLugarDto;
import mx.com.traveloaxaca.comunidad.repo.ResenaLugarRepositorio;
import mx.com.traveloaxaca.comunidad.repo.ResenaLugarRepositorio.FotoFila;
import mx.com.traveloaxaca.comunidad.repo.ResenaLugarRepositorio.ResenaFila;
import mx.com.traveloaxaca.explorar.servicio.ExplorarServicio;
import mx.com.traveloaxaca.negocios.almacen.AlmacenMedios;
import mx.com.traveloaxaca.negocios.repo.MedioRepositorio;
import mx.com.traveloaxaca.negocios.servicio.CatalogoServicio;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Reseñas con estrellas y fotos de visitantes sobre lugares. Todo entra pendiente de revisión
 * (salvo que la configuración resenas_lugar_publicar_directo valga 1 y la reseña pase el filtro).
 * Es independiente de las reseñas de negocios.
 */
@Service
public class ResenaLugarServicio {

    private static final Set<String> ORDENES = Set.of("recientes", "mejor", "peor");
    private static final int TEXTO_MINIMO = 20;

    private final ResenaLugarRepositorio repo;
    private final CatalogoServicio catalogo;
    private final AlmacenMedios almacen;
    private final FiltroContenido filtro;
    private final ComunidadConfig cfg;
    private final MedioRepositorio medios;

    public ResenaLugarServicio(ResenaLugarRepositorio repo, CatalogoServicio catalogo, AlmacenMedios almacen,
                               FiltroContenido filtro, ComunidadConfig cfg, MedioRepositorio medios) {
        this.repo = repo;
        this.catalogo = catalogo;
        this.almacen = almacen;
        this.filtro = filtro;
        this.cfg = cfg;
        this.medios = medios;
    }

    // ---------------- lectura pública ----------------

    @Transactional(readOnly = true)
    public ResenasPublicasDto publicas(String slug, String destino, String orden, Integer pagina, Integer tamano,
                                       UUID usuarioId) {
        String o = orden == null || orden.isBlank() ? "recientes" : orden;
        if (!ORDENES.contains(o)) {
            throw BusinessException.invalida("El orden debe ser recientes, mejor o peor.",
                    Map.of("orden", "Valores: recientes, mejor, peor."));
        }
        UUID lugarId = lugarPorSlug(slug, destino);
        int pag = ResenaServicio.pagina(pagina);
        int tam = ResenaServicio.tamano(tamano);
        List<ResenaFila> filas = repo.publicadas(lugarId, o, tam, pag * tam);
        return new ResenasPublicasDto(new Pagina<>(aDtos(filas, false, usuarioId), repo.contarPublicadas(lugarId), pag, tam),
                calificacion(lugarId));
    }

    @Transactional(readOnly = true)
    public Pagina<FotoLugarDto> galeria(String slug, String destino, Integer pagina, Integer tamano) {
        UUID lugarId = lugarPorSlug(slug, destino);
        int pag = ResenaServicio.pagina(pagina);
        int tam = ResenaServicio.tamano(tamano);
        List<FotoLugarDto> fotos = repo.galeria(lugarId, tam, pag * tam).stream()
                .map(f -> new FotoLugarDto(f.medioId(), almacen.urlPublica(f.claveAlmacenamiento()),
                        Nombres.corto(f.autorNombre()), f.creadoEn()))
                .toList();
        return new Pagina<>(fotos, repo.contarGaleria(lugarId), pag, tam);
    }

    /** Promedio y distribución. El promedio solo se muestra desde el mínimo configurado de reseñas. */
    public CalificacionDto calificacion(UUID lugarId) {
        Map<Integer, Integer> dist = new LinkedHashMap<>();
        for (int i = 5; i >= 1; i--) {
            dist.put(i, 0);
        }
        int total = 0;
        long suma = 0;
        for (var d : repo.distribucion(lugarId)) {
            dist.put(d.calificacion(), d.total());
            total += d.total();
            suma += (long) d.calificacion() * d.total();
        }
        BigDecimal promedio = null;
        if (total >= cfg.entero("resenas_min_para_promedio", 3)) {
            promedio = BigDecimal.valueOf(suma).divide(BigDecimal.valueOf(total), 1, java.math.RoundingMode.HALF_UP);
        }
        return new CalificacionDto(promedio, total, dist);
    }

    // ---------------- la reseña propia ----------------

    @Transactional(readOnly = true)
    public ResenaDto mia(UUID usuarioId, UUID lugarId) {
        ResenaFila r = repo.deUsuario(lugarId, usuarioId)
                .orElseThrow(() -> BusinessException.noEncontrado("Todavía no reseñas este lugar."));
        return aDtos(List.of(r), true, usuarioId).get(0);
    }

    @Transactional
    public ResenaDto crear(UUID usuarioId, UUID lugarId, ResenaEntradaDto dto) {
        exigirCorreoVerificado(usuarioId);
        exigirLugarPublicado(lugarId);
        if (repo.deUsuario(lugarId, usuarioId).isPresent()) {
            throw BusinessException.conflicto("Ya reseñaste este lugar. Puedes editar tu reseña.");
        }
        String texto = validarTexto(dto);
        validarFecha(dto.fechaVisita());
        String estado = estadoInicial(dto.titulo(), texto);
        UUID id;
        try {
            id = repo.crear(lugarId, usuarioId, dto.calificacion(), limpiar(dto.titulo()), texto, dto.fechaVisita(),
                    catalogo.idioma(dto.idioma()), estado);
        } catch (DuplicateKeyException e) {
            throw BusinessException.conflicto("Ya reseñaste este lugar. Puedes editar tu reseña.");
        }
        return aDtos(List.of(repo.porId(id).orElseThrow()), true, usuarioId).get(0);
    }

    @Transactional
    public ResenaDto editar(UUID usuarioId, UUID resenaId, ResenaEntradaDto dto) {
        ResenaFila r = propia(usuarioId, resenaId);
        if ("rechazada".equals(r.estado()) || "oculta".equals(r.estado())) {
            throw BusinessException.conflicto("El equipo revisó tu reseña y ya no se puede editar.");
        }
        int dias = cfg.entero("resena_editable_dias", 30);
        if (r.creadoEn().isBefore(OffsetDateTime.now().minusDays(dias))) {
            throw BusinessException.conflicto("Tu reseña solo se puede editar durante " + dias + " días.");
        }
        String texto = validarTexto(dto);
        validarFecha(dto.fechaVisita());
        repo.actualizar(resenaId, dto.calificacion(), limpiar(dto.titulo()), texto, dto.fechaVisita(),
                estadoInicial(dto.titulo(), texto));
        return aDtos(List.of(repo.porId(resenaId).orElseThrow()), true, usuarioId).get(0);
    }

    @Transactional
    public void borrar(UUID usuarioId, UUID resenaId) {
        propia(usuarioId, resenaId);
        repo.eliminar(resenaId);
    }

    // ---------------- fotos en la reseña ----------------

    @Transactional
    public ResenaDto agregarFotoAResena(UUID usuarioId, UUID resenaId, UUID medioId) {
        ResenaFila r = propia(usuarioId, resenaId);
        validarMedio(usuarioId, medioId);
        int maximo = cfg.entero("fotos_max_resena", 3);
        int actuales = repo.contarFotosDeResena(resenaId);
        if (actuales >= maximo) {
            throw BusinessException.invalida("Una reseña admite máximo " + maximo + " fotos.");
        }
        limiteDiario(usuarioId);
        repo.agregarFotoAResena(resenaId, medioId, actuales);
        return aDtos(List.of(repo.porId(r.id()).orElseThrow()), true, usuarioId).get(0);
    }

    @Transactional
    public void quitarFotoDeResena(UUID usuarioId, UUID resenaId, UUID medioId) {
        propia(usuarioId, resenaId);
        if (!repo.quitarFotoDeResena(resenaId, medioId)) {
            throw BusinessException.noEncontrado("Esa foto no está en tu reseña.");
        }
        medios.marcarEliminado(medioId);
    }

    // ---------------- fotos sueltas del lugar ----------------

    @Transactional
    public List<MiFotoLugarDto> subirFoto(UUID usuarioId, UUID lugarId, UUID medioId) {
        exigirCorreoVerificado(usuarioId);
        exigirLugarPublicado(lugarId);
        validarMedio(usuarioId, medioId);
        limiteDiario(usuarioId);
        repo.agregarFotoSuelta(lugarId, usuarioId, medioId);
        return misFotos(usuarioId, lugarId);
    }

    @Transactional(readOnly = true)
    public List<MiFotoLugarDto> misFotos(UUID usuarioId, UUID lugarId) {
        return repo.misFotosSueltas(lugarId, usuarioId).stream()
                .map(f -> new MiFotoLugarDto(f.medioId(), almacen.urlPublica(f.claveAlmacenamiento()), f.moderacion(),
                        f.creadoEn()))
                .toList();
    }

    @Transactional
    public void quitarFoto(UUID usuarioId, UUID lugarId, UUID medioId) {
        if (!repo.quitarFotoSuelta(lugarId, usuarioId, medioId)) {
            throw BusinessException.noEncontrado("No encontramos esa foto tuya en este lugar.");
        }
        medios.marcarEliminado(medioId);
    }

    // ---------------- apoyo ----------------

    private UUID lugarPorSlug(String slug, String destino) {
        String d = destino == null || destino.isBlank() ? ExplorarServicio.DESTINO_BASE : destino.trim().toLowerCase();
        return repo.lugarPublicadoPorSlug(slug, d).orElseThrow(() -> BusinessException.noEncontrado("No encontramos ese lugar."));
    }

    private void exigirLugarPublicado(UUID lugarId) {
        if (!repo.lugarPublicado(lugarId)) {
            throw BusinessException.noEncontrado("No encontramos ese lugar.");
        }
    }

    private void exigirCorreoVerificado(UUID usuarioId) {
        if (!repo.correoVerificado(usuarioId)) {
            throw BusinessException.prohibido("Confirma tu correo para dejar reseñas y fotos.");
        }
    }

    private ResenaFila propia(UUID usuarioId, UUID resenaId) {
        return repo.porId(resenaId).filter(r -> usuarioId.equals(r.usuarioId()))
                .orElseThrow(() -> BusinessException.noEncontrado("No encontramos esa reseña."));
    }

    /** Todo entra pendiente, salvo que se haya activado la publicación directa y el texto pase el filtro. */
    private String estadoInicial(String titulo, String texto) {
        boolean directo = cfg.entero("resenas_lugar_publicar_directo", 0) == 1;
        return directo && filtro.motivoDeRevision(titulo, texto).isEmpty() ? "publicada" : "pendiente";
    }

    private void validarMedio(UUID usuarioId, UUID medioId) {
        var m = repo.medioSubido(medioId)
                .filter(x -> usuarioId.equals(x.subidoPor()))
                .orElseThrow(() -> BusinessException.noEncontrado("No encontramos esa foto."));
        if (m.hash() == null) {
            throw BusinessException.invalida("Primero confirma la subida de la foto.");
        }
        if (!"imagen".equals(m.tipo()) || m.enUso() || !"pendiente".equals(m.moderacion())) {
            throw BusinessException.invalida("Esa foto no se puede usar aquí.");
        }
    }

    private void limiteDiario(UUID usuarioId) {
        int maximo = cfg.entero("fotos_lugar_max_dia", 10);
        if (repo.fotosUltimas24h(usuarioId) >= maximo) {
            throw BusinessException.demasiadasSolicitudes("Llegaste al límite de " + maximo + " fotos por día. Vuelve mañana.");
        }
    }

    private static String validarTexto(ResenaEntradaDto dto) {
        String t = dto.texto() == null ? "" : dto.texto().trim();
        if (t.length() < TEXTO_MINIMO) {
            String m = "Cuéntanos un poco más: mínimo " + TEXTO_MINIMO + " caracteres.";
            throw BusinessException.invalida(m, Map.of("texto", m));
        }
        return t;
    }

    private static void validarFecha(LocalDate fecha) {
        if (fecha != null && fecha.isAfter(LocalDate.now().plusDays(1))) {
            String m = "La fecha de visita no puede ser futura.";
            throw BusinessException.invalida(m, Map.of("fechaVisita", m));
        }
    }

    private static String limpiar(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    /** privado = true cuando la ve su autor: muestra el estado y las fotos aún no aprobadas. */
    private List<ResenaDto> aDtos(List<ResenaFila> filas, boolean privado, UUID usuarioId) {
        Map<UUID, List<FotoFila>> fotos = repo.fotos(filas.stream().map(ResenaFila::id).toList(), !privado).stream()
                .collect(Collectors.groupingBy(FotoFila::resenaId));
        List<ResenaDto> r = new ArrayList<>();
        for (ResenaFila f : filas) {
            List<FotoResenaDto> fs = fotos.getOrDefault(f.id(), List.of()).stream()
                    .map(x -> new FotoResenaDto(x.medioId(), almacen.urlPublica(x.claveAlmacenamiento()),
                            privado ? x.moderacion() : null))
                    .toList();
            r.add(new ResenaDto(f.id(), f.calificacion(), f.titulo(), f.texto(), f.fechaVisita(),
                    Nombres.corto(f.autorNombre()), f.creadoEn(), 0, privado ? f.estado() : null, fs, null,
                    privado || (usuarioId != null && usuarioId.equals(f.usuarioId())), false));
        }
        return r;
    }
}
