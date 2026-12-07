package mx.com.traveloaxaca.comunidad.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Datos de salida de las fotos de visitantes y de la cola de moderación de lugares. */
public final class ComunidadLugarDtos {

    private ComunidadLugarDtos() {
    }

    /** Foto de un visitante ya aprobada, para la galería pública del lugar. */
    public record FotoLugarDto(UUID medioId, String url, String autorNombre, OffsetDateTime creadoEn) {
    }

    /** Una foto mía sobre el lugar, con su estado de revisión (pendiente, aprobado o rechazado). */
    public record MiFotoLugarDto(UUID medioId, String url, String moderacion, OffsetDateTime creadoEn) {
    }

    /**
     * Elemento de la cola de moderación de lugares. tipo: resena_lugar o foto_lugar.
     * Trae el texto completo, el autor y la imagen para poder decidir sin salir del panel.
     */
    public record ColaLugarItemDto(String tipo, UUID id, String estado, UUID lugarId, String lugarSlug,
                                   String lugarNombre, String autorNombre, Integer calificacion, String titulo,
                                   String texto, String imagenUrl, boolean enResena, OffsetDateTime creadoEn) {
    }
}
