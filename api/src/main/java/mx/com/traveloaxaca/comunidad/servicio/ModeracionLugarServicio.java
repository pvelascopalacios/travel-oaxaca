package mx.com.traveloaxaca.comunidad.servicio;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import mx.com.traveloaxaca.comun.api.Pagina;
import mx.com.traveloaxaca.comun.error.BusinessException;
import mx.com.traveloaxaca.comunidad.dto.ComunidadLugarDtos.ColaLugarItemDto;
import mx.com.traveloaxaca.comunidad.repo.ResenaLugarRepositorio;
import mx.com.traveloaxaca.comunidad.repo.ResenaLugarRepositorio.Moderable;
import mx.com.traveloaxaca.negocios.almacen.AlmacenMedios;
import mx.com.traveloaxaca.negocios.servicio.Actor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Cola y decisiones del equipo sobre las reseñas y fotos de visitantes de los lugares. */
@Service
public class ModeracionLugarServicio {

    private static final Set<String> TIPOS = Set.of("resena_lugar", "foto_lugar");

    private final ResenaLugarRepositorio repo;
    private final AlmacenMedios almacen;

    public ModeracionLugarServicio(ResenaLugarRepositorio repo, AlmacenMedios almacen) {
        this.repo = repo;
        this.almacen = almacen;
    }

    @Transactional(readOnly = true)
    public Pagina<ColaLugarItemDto> cola(String tipo, Integer pagina, Integer tamano) {
        String t = tipo == null || tipo.isBlank() ? null : tipo;
        if (t != null && !TIPOS.contains(t)) {
            throw BusinessException.invalida("El tipo debe ser resena_lugar o foto_lugar.",
                    Map.of("tipo", "Valores: resena_lugar, foto_lugar."));
        }
        int pag = ResenaServicio.pagina(pagina);
        int tam = ResenaServicio.tamano(tamano);
        List<ColaLugarItemDto> items = repo.cola(t, tam, pag * tam).stream()
                .map(f -> new ColaLugarItemDto(f.tipo(), f.id(), f.estado(), f.lugarId(), f.lugarSlug(), f.lugarNombre(),
                        f.autorNombre(), f.calificacion(), f.titulo(), f.texto(),
                        f.claveAlmacenamiento() == null ? null : almacen.urlPublica(f.claveAlmacenamiento()),
                        f.enResena(), f.creadoEn()))
                .toList();
        return new Pagina<>(items, repo.contarCola(t), pag, tam);
    }

    @Transactional
    public void publicarResena(Actor actor, UUID id) {
        Moderable r = resena(id);
        if ("publicada".equals(r.estado())) {
            throw BusinessException.conflicto("Esa reseña ya está publicada.");
        }
        repo.estadoResena(id, "publicada", actor.usuarioId());
    }

    @Transactional
    public void ocultarResena(Actor actor, UUID id) {
        cambiar(actor, id, "oculta");
    }

    @Transactional
    public void rechazarResena(Actor actor, UUID id) {
        cambiar(actor, id, "rechazada");
    }

    private void cambiar(Actor actor, UUID id, String estado) {
        Moderable r = resena(id);
        if (estado.equals(r.estado())) {
            throw BusinessException.conflicto("Esa reseña ya está en ese estado.");
        }
        repo.estadoResena(id, estado, actor.usuarioId());
    }

    private Moderable resena(UUID id) {
        return repo.resenaModerable(id).orElseThrow(() -> BusinessException.noEncontrado("No encontramos esa reseña."));
    }

    @Transactional
    public void aprobarFoto(Actor actor, UUID medioId) {
        foto(medioId);
        repo.resolverFoto(medioId, true, actor.usuarioId(), null);
    }

    @Transactional
    public void rechazarFoto(Actor actor, UUID medioId, String motivo) {
        foto(medioId);
        repo.resolverFoto(medioId, false, actor.usuarioId(), motivo.trim());
    }

    private void foto(UUID medioId) {
        if (!repo.esFotoDeLugar(medioId)) {
            throw BusinessException.noEncontrado("No encontramos esa foto de lugar.");
        }
    }
}
