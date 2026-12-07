package mx.com.traveloaxaca.comunidad.repo;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Reseñas y fotos de visitantes sobre lugares, y la cola de moderación de ambas. */
@Repository
public class ResenaLugarRepositorio {

    public record ResenaFila(UUID id, UUID lugarId, UUID usuarioId, int calificacion, String titulo, String texto,
                             LocalDate fechaVisita, String autorNombre, OffsetDateTime creadoEn, String estado) {
    }

    public record FotoFila(UUID resenaId, UUID medioId, String claveAlmacenamiento, String moderacion) {
    }

    public record DistribucionFila(int calificacion, int total) {
    }

    public record FotoPublicaFila(UUID medioId, String claveAlmacenamiento, String autorNombre, OffsetDateTime creadoEn) {
    }

    public record MiFotoFila(UUID medioId, String claveAlmacenamiento, String moderacion, OffsetDateTime creadoEn) {
    }

    public record MedioSubido(UUID id, String tipo, String hash, UUID subidoPor, String moderacion, boolean enUso) {
    }

    public record Moderable(UUID id, String estado, UUID lugarId, UUID autorId) {
    }

    public record ColaFila(String tipo, UUID id, String estado, UUID lugarId, String lugarSlug, String lugarNombre,
                           String autorNombre, Integer calificacion, String titulo, String texto,
                           String claveAlmacenamiento, boolean enResena, OffsetDateTime creadoEn) {
    }

    private static final String SELECT = """
            SELECT r.id, r.lugar_id, r.usuario_id, CAST(r.calificacion AS integer) AS calificacion, r.titulo, r.texto,
                   r.fecha_visita, u.nombre AS autor_nombre, r.creado_en, r.estado
            FROM resena_lugar r JOIN usuario u ON u.id = r.usuario_id
            """;

    private static final String COLA = """
            WITH cola AS (
              SELECT 'resena_lugar' AS tipo, r.id, r.estado, r.lugar_id, r.calificacion, r.titulo, r.texto,
                     CAST(NULL AS text) AS clave, false AS en_resena, r.usuario_id, r.creado_en
              FROM resena_lugar r
              WHERE r.eliminado_en IS NULL AND (r.estado = 'pendiente' OR (r.estado = 'oculta' AND r.auto_moderada))
              UNION ALL
              SELECT 'foto_lugar', me.id, me.moderacion, f.lugar_id, CAST(NULL AS smallint), CAST(NULL AS text),
                     CAST(NULL AS text), me.clave_almacenamiento, false, f.usuario_id, me.creado_en
              FROM lugar_foto_usuario f JOIN medio me ON me.id = f.medio_id
              WHERE f.eliminado_en IS NULL AND me.eliminado_en IS NULL AND me.moderacion = 'pendiente' AND me.hash IS NOT NULL
              UNION ALL
              SELECT 'foto_lugar', me.id, me.moderacion, r.lugar_id, CAST(NULL AS smallint), CAST(NULL AS text),
                     CAST(NULL AS text), me.clave_almacenamiento, true, r.usuario_id, me.creado_en
              FROM resena_lugar_medio rm JOIN resena_lugar r ON r.id = rm.resena_lugar_id JOIN medio me ON me.id = rm.medio_id
              WHERE r.eliminado_en IS NULL AND me.eliminado_en IS NULL AND me.moderacion = 'pendiente' AND me.hash IS NOT NULL
            )
            """;

    private final JdbcClient jdbc;

    public ResenaLugarRepositorio(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    // ---------------- lugar ----------------

    public Optional<UUID> lugarPublicadoPorSlug(String slug, String destino) {
        return jdbc.sql("""
                SELECT l.id FROM lugar l JOIN destino d ON d.id = l.destino_id AND d.codigo = :d
                WHERE l.slug = :s AND l.estado = 'publicado' AND l.eliminado_en IS NULL""")
                .param("s", slug).param("d", destino).query(UUID.class).optional();
    }

    public boolean lugarPublicado(UUID lugarId) {
        return jdbc.sql("SELECT EXISTS (SELECT 1 FROM lugar WHERE id = :id AND estado = 'publicado' AND eliminado_en IS NULL)")
                .param("id", lugarId).query(Boolean.class).single();
    }

    public boolean correoVerificado(UUID usuarioId) {
        return jdbc.sql("SELECT correo_verificado_en IS NOT NULL FROM usuario WHERE id = :u")
                .param("u", usuarioId).query(Boolean.class).optional().orElse(false);
    }

    // ---------------- lectura de reseñas ----------------

    public List<ResenaFila> publicadas(UUID lugarId, String orden, int limite, int desplazamiento) {
        String order = switch (orden) {
            case "mejor" -> " ORDER BY r.calificacion DESC, r.creado_en DESC, r.id";
            case "peor" -> " ORDER BY r.calificacion ASC, r.creado_en DESC, r.id";
            default -> " ORDER BY r.creado_en DESC, r.id";
        };
        return jdbc.sql(SELECT + " WHERE r.lugar_id = :l AND r.estado = 'publicada' AND r.eliminado_en IS NULL" + order
                + " LIMIT :n OFFSET :o")
                .param("l", lugarId).param("n", limite).param("o", desplazamiento).query(ResenaFila.class).list();
    }

    public long contarPublicadas(UUID lugarId) {
        return jdbc.sql("SELECT count(*) FROM resena_lugar_visible WHERE lugar_id = :l")
                .param("l", lugarId).query(Long.class).single();
    }

    public List<DistribucionFila> distribucion(UUID lugarId) {
        return jdbc.sql("""
                SELECT CAST(calificacion AS integer) AS calificacion, CAST(count(*) AS integer) AS total
                FROM resena_lugar_visible WHERE lugar_id = :l GROUP BY calificacion""")
                .param("l", lugarId).query(DistribucionFila.class).list();
    }

    public Optional<ResenaFila> porId(UUID id) {
        return jdbc.sql(SELECT + " WHERE r.id = :id AND r.eliminado_en IS NULL")
                .param("id", id).query(ResenaFila.class).optional();
    }

    public Optional<ResenaFila> deUsuario(UUID lugarId, UUID usuarioId) {
        return jdbc.sql(SELECT + " WHERE r.lugar_id = :l AND r.usuario_id = :u AND r.eliminado_en IS NULL")
                .param("l", lugarId).param("u", usuarioId).query(ResenaFila.class).optional();
    }

    /** Fotos de varias reseñas. soloAprobadas = true para el público. */
    public List<FotoFila> fotos(List<UUID> resenaIds, boolean soloAprobadas) {
        if (resenaIds.isEmpty()) {
            return List.of();
        }
        return jdbc.sql("""
                SELECT rm.resena_lugar_id AS resena_id, me.id AS medio_id, me.clave_almacenamiento, me.moderacion
                FROM resena_lugar_medio rm JOIN medio me ON me.id = rm.medio_id
                WHERE rm.resena_lugar_id IN (:ids) AND me.eliminado_en IS NULL
                  AND (:aprobadas = false OR me.moderacion = 'aprobado')
                ORDER BY rm.resena_lugar_id, rm.orden, rm.creado_en""")
                .param("ids", resenaIds).param("aprobadas", soloAprobadas).query(FotoFila.class).list();
    }

    // ---------------- escritura de reseñas ----------------

    public UUID crear(UUID lugarId, UUID usuarioId, int calificacion, String titulo, String texto,
                      LocalDate fechaVisita, String idioma, String estado) {
        return jdbc.sql("""
                INSERT INTO resena_lugar (lugar_id, usuario_id, calificacion, titulo, texto, fecha_visita, idioma_codigo,
                                          estado, auto_moderada)
                VALUES (:l, :u, :c, :t, :x, :f, :i, :e, :e = 'publicada')
                RETURNING id""")
                .param("l", lugarId).param("u", usuarioId).param("c", calificacion).param("t", titulo)
                .param("x", texto).param("f", fechaVisita).param("i", idioma).param("e", estado)
                .query(UUID.class).single();
    }

    public void actualizar(UUID id, int calificacion, String titulo, String texto, LocalDate fechaVisita, String estado) {
        jdbc.sql("""
                UPDATE resena_lugar SET calificacion = :c, titulo = :t, texto = :x, fecha_visita = :f, estado = :e,
                                        auto_moderada = (:e = 'publicada'), moderada_por = NULL, actualizado_en = now()
                WHERE id = :id""")
                .param("c", calificacion).param("t", titulo).param("x", texto).param("f", fechaVisita)
                .param("e", estado).param("id", id).update();
    }

    public void eliminar(UUID id) {
        jdbc.sql("UPDATE resena_lugar SET eliminado_en = now() WHERE id = :id").param("id", id).update();
    }

    // ---------------- fotos ----------------

    public int contarFotosDeResena(UUID resenaId) {
        return jdbc.sql("""
                SELECT CAST(count(*) AS integer) FROM resena_lugar_medio rm JOIN medio me ON me.id = rm.medio_id
                WHERE rm.resena_lugar_id = :r AND me.eliminado_en IS NULL""")
                .param("r", resenaId).query(Integer.class).single();
    }

    /** Fotos que la persona subió en las últimas 24 horas (sueltas y en reseñas), para el límite diario. */
    public int fotosUltimas24h(UUID usuarioId) {
        return jdbc.sql("""
                SELECT CAST((SELECT count(*) FROM lugar_foto_usuario WHERE usuario_id = :u AND creado_en > now() - interval '1 day')
                          + (SELECT count(*) FROM resena_lugar_medio rm JOIN resena_lugar r ON r.id = rm.resena_lugar_id
                             WHERE r.usuario_id = :u AND rm.creado_en > now() - interval '1 day') AS integer)""")
                .param("u", usuarioId).query(Integer.class).single();
    }

    public Optional<MedioSubido> medioSubido(UUID medioId) {
        return jdbc.sql("""
                SELECT me.id, me.tipo, me.hash, me.subido_por, me.moderacion,
                       (EXISTS (SELECT 1 FROM resena_medio WHERE medio_id = me.id)
                        OR EXISTS (SELECT 1 FROM negocio_medio WHERE medio_id = me.id)
                        OR EXISTS (SELECT 1 FROM lugar_medio WHERE medio_id = me.id)
                        OR EXISTS (SELECT 1 FROM resena_lugar_medio WHERE medio_id = me.id)
                        OR EXISTS (SELECT 1 FROM lugar_foto_usuario WHERE medio_id = me.id)) AS en_uso
                FROM medio me WHERE me.id = :id AND me.eliminado_en IS NULL""")
                .param("id", medioId).query(MedioSubido.class).optional();
    }

    public void agregarFotoAResena(UUID resenaId, UUID medioId, int orden) {
        jdbc.sql("INSERT INTO resena_lugar_medio (resena_lugar_id, medio_id, orden) VALUES (:r, :m, :o)")
                .param("r", resenaId).param("m", medioId).param("o", orden).update();
    }

    public boolean quitarFotoDeResena(UUID resenaId, UUID medioId) {
        return jdbc.sql("DELETE FROM resena_lugar_medio WHERE resena_lugar_id = :r AND medio_id = :m")
                .param("r", resenaId).param("m", medioId).update() > 0;
    }

    public void agregarFotoSuelta(UUID lugarId, UUID usuarioId, UUID medioId) {
        jdbc.sql("INSERT INTO lugar_foto_usuario (lugar_id, usuario_id, medio_id) VALUES (:l, :u, :m)")
                .param("l", lugarId).param("u", usuarioId).param("m", medioId).update();
    }

    public boolean quitarFotoSuelta(UUID lugarId, UUID usuarioId, UUID medioId) {
        return jdbc.sql("""
                UPDATE lugar_foto_usuario SET eliminado_en = now()
                WHERE lugar_id = :l AND usuario_id = :u AND medio_id = :m AND eliminado_en IS NULL""")
                .param("l", lugarId).param("u", usuarioId).param("m", medioId).update() > 0;
    }

    public List<MiFotoFila> misFotosSueltas(UUID lugarId, UUID usuarioId) {
        return jdbc.sql("""
                SELECT me.id AS medio_id, me.clave_almacenamiento, me.moderacion, f.creado_en
                FROM lugar_foto_usuario f JOIN medio me ON me.id = f.medio_id
                WHERE f.lugar_id = :l AND f.usuario_id = :u AND f.eliminado_en IS NULL AND me.eliminado_en IS NULL
                ORDER BY f.creado_en DESC""")
                .param("l", lugarId).param("u", usuarioId).query(MiFotoFila.class).list();
    }

    private static final String GALERIA = """
            FROM (
              SELECT me.id AS medio_id, me.clave_almacenamiento, u.nombre AS autor_nombre, f.creado_en
              FROM lugar_foto_usuario f JOIN medio me ON me.id = f.medio_id JOIN usuario u ON u.id = f.usuario_id
              WHERE f.lugar_id = :l AND f.eliminado_en IS NULL AND me.eliminado_en IS NULL AND me.moderacion = 'aprobado'
              UNION ALL
              SELECT me.id, me.clave_almacenamiento, u.nombre, rm.creado_en
              FROM resena_lugar_medio rm
              JOIN resena_lugar r ON r.id = rm.resena_lugar_id AND r.estado = 'publicada' AND r.eliminado_en IS NULL
              JOIN medio me ON me.id = rm.medio_id JOIN usuario u ON u.id = r.usuario_id
              WHERE r.lugar_id = :l AND me.eliminado_en IS NULL AND me.moderacion = 'aprobado'
            ) g
            """;

    /** Galería pública: fotos sueltas aprobadas y fotos aprobadas de reseñas publicadas. */
    public List<FotoPublicaFila> galeria(UUID lugarId, int limite, int desplazamiento) {
        return jdbc.sql("SELECT g.medio_id, g.clave_almacenamiento, g.autor_nombre, g.creado_en " + GALERIA
                + " ORDER BY g.creado_en DESC, g.medio_id LIMIT :n OFFSET :o")
                .param("l", lugarId).param("n", limite).param("o", desplazamiento).query(FotoPublicaFila.class).list();
    }

    public long contarGaleria(UUID lugarId) {
        return jdbc.sql("SELECT count(*) " + GALERIA).param("l", lugarId).query(Long.class).single();
    }

    // ---------------- moderación ----------------

    public List<ColaFila> cola(String tipo, int limite, int desplazamiento) {
        return jdbc.sql(COLA + """
                SELECT c.tipo, c.id, c.estado, c.lugar_id, l.slug AS lugar_slug, COALESCE(lt.nombre, l.slug) AS lugar_nombre,
                       u.nombre AS autor_nombre, CAST(c.calificacion AS integer) AS calificacion, c.titulo, c.texto,
                       c.clave AS clave_almacenamiento, c.en_resena, c.creado_en
                FROM cola c JOIN lugar l ON l.id = c.lugar_id
                LEFT JOIN lugar_traduccion lt ON lt.lugar_id = l.id AND lt.idioma_codigo = 'es'
                JOIN usuario u ON u.id = c.usuario_id
                WHERE (CAST(:t AS text) IS NULL OR c.tipo = :t)
                ORDER BY c.creado_en, c.id LIMIT :l2 OFFSET :o""")
                .param("t", tipo).param("l2", limite).param("o", desplazamiento).query(ColaFila.class).list();
    }

    public long contarCola(String tipo) {
        return jdbc.sql(COLA + "SELECT count(*) FROM cola c WHERE (CAST(:t AS text) IS NULL OR c.tipo = :t)")
                .param("t", tipo).query(Long.class).single();
    }

    public Optional<Moderable> resenaModerable(UUID id) {
        return jdbc.sql("""
                SELECT id, estado, lugar_id, usuario_id AS autor_id FROM resena_lugar
                WHERE id = :id AND eliminado_en IS NULL FOR UPDATE""")
                .param("id", id).query(Moderable.class).optional();
    }

    public void estadoResena(UUID id, String estado, UUID revisor) {
        jdbc.sql("UPDATE resena_lugar SET estado = :e, moderada_por = :r, auto_moderada = false, actualizado_en = now() WHERE id = :id")
                .param("e", estado).param("r", revisor).param("id", id).update();
    }

    public boolean esFotoDeLugar(UUID medioId) {
        return jdbc.sql("""
                SELECT EXISTS (SELECT 1 FROM lugar_foto_usuario f WHERE f.medio_id = :m AND f.eliminado_en IS NULL)
                    OR EXISTS (SELECT 1 FROM resena_lugar_medio rm JOIN resena_lugar r ON r.id = rm.resena_lugar_id
                               WHERE rm.medio_id = :m AND r.eliminado_en IS NULL)""")
                .param("m", medioId).query(Boolean.class).single();
    }

    public void resolverFoto(UUID medioId, boolean aprobada, UUID revisor, String motivo) {
        jdbc.sql("""
                UPDATE medio SET moderacion = :e, revisado_por = :r, revisado_en = now(), motivo_rechazo = :m
                WHERE id = :id""")
                .param("e", aprobada ? "aprobado" : "rechazado").param("r", revisor).param("m", motivo)
                .param("id", medioId).update();
    }
}
