package mx.com.traveloaxaca.comunidad.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import mx.com.traveloaxaca.comun.api.ApiResponse;
import mx.com.traveloaxaca.comun.api.ApiResponses;
import mx.com.traveloaxaca.comun.api.Pagina;
import mx.com.traveloaxaca.comunidad.dto.ComunidadDtos.FotoEntradaDto;
import mx.com.traveloaxaca.comunidad.dto.ComunidadDtos.ResenaDto;
import mx.com.traveloaxaca.comunidad.dto.ComunidadDtos.ResenaEntradaDto;
import mx.com.traveloaxaca.comunidad.dto.ComunidadDtos.ResenasPublicasDto;
import mx.com.traveloaxaca.comunidad.dto.ComunidadLugarDtos.FotoLugarDto;
import mx.com.traveloaxaca.comunidad.dto.ComunidadLugarDtos.MiFotoLugarDto;
import mx.com.traveloaxaca.comunidad.servicio.ResenaLugarServicio;
import mx.com.traveloaxaca.negocios.servicio.Actor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Reseñas con estrellas y fotos de visitantes en los lugares: lectura pública y aportes de la persona. */
@RestController
@Tag(name = "Reseñas y fotos de lugares")
public class ResenaLugarController {

    private final ResenaLugarServicio servicio;

    public ResenaLugarController(ResenaLugarServicio servicio) {
        this.servicio = servicio;
    }

    @Operation(summary = "Reseñas publicadas de un lugar con su calificación (orden: recientes, mejor, peor)")
    @GetMapping("/api/v1/publico/lugares/{slug}/resenas")
    public ApiResponse<ResenasPublicasDto> publicas(@AuthenticationPrincipal Jwt jwt, @PathVariable String slug,
                                                    @RequestParam(required = false) String destino,
                                                    @RequestParam(required = false) String orden,
                                                    @RequestParam(required = false) Integer pagina,
                                                    @RequestParam(required = false) Integer tamano) {
        return ApiResponses.ok(servicio.publicas(slug, destino, orden, pagina, tamano,
                jwt == null ? null : Actor.de(jwt).usuarioId()));
    }

    @Operation(summary = "Galería de fotos de visitantes ya aprobadas (sueltas y de reseñas publicadas)")
    @GetMapping("/api/v1/publico/lugares/{slug}/fotos")
    public ApiResponse<Pagina<FotoLugarDto>> galeria(@PathVariable String slug,
                                                     @RequestParam(required = false) String destino,
                                                     @RequestParam(required = false) Integer pagina,
                                                     @RequestParam(required = false) Integer tamano) {
        return ApiResponses.ok(servicio.galeria(slug, destino, pagina, tamano));
    }

    @Operation(summary = "Mi reseña de un lugar (con su estado y fotos)")
    @GetMapping("/api/v1/mi/lugares/{lugarId}/resena")
    public ApiResponse<ResenaDto> mia(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID lugarId) {
        return ApiResponses.ok(servicio.mia(Actor.de(jwt).usuarioId(), lugarId));
    }

    @Operation(summary = "Dejar una reseña de un lugar (una por lugar; queda pendiente de revisión)")
    @PostMapping("/api/v1/mi/lugares/{lugarId}/resena")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ResenaDto> crear(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID lugarId,
                                        @Valid @RequestBody ResenaEntradaDto cuerpo) {
        ResenaDto r = servicio.crear(Actor.de(jwt).usuarioId(), lugarId, cuerpo);
        return "pendiente".equals(r.estado())
                ? ApiResponses.ok(r, List.of("Recibimos tu reseña. La revisaremos antes de publicarla."))
                : ApiResponses.ok(r, List.of("¡Gracias! Tu reseña ya es visible."));
    }

    @Operation(summary = "Editar mi reseña de un lugar (dentro del plazo configurado)")
    @PutMapping("/api/v1/mi/lugares/resenas/{id}")
    public ApiResponse<ResenaDto> editar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                         @Valid @RequestBody ResenaEntradaDto cuerpo) {
        return ApiResponses.ok(servicio.editar(Actor.de(jwt).usuarioId(), id, cuerpo));
    }

    @Operation(summary = "Borrar mi reseña de un lugar")
    @DeleteMapping("/api/v1/mi/lugares/resenas/{id}")
    public ApiResponse<Void> borrar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        servicio.borrar(Actor.de(jwt).usuarioId(), id);
        return ApiResponses.ok(null);
    }

    @Operation(summary = "Agregar una foto ya subida y confirmada a mi reseña de un lugar")
    @PostMapping("/api/v1/mi/lugares/resenas/{id}/fotos")
    public ApiResponse<ResenaDto> agregarFotoAResena(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                                     @Valid @RequestBody FotoEntradaDto cuerpo) {
        return ApiResponses.ok(servicio.agregarFotoAResena(Actor.de(jwt).usuarioId(), id, cuerpo.medioId()),
                List.of("La foto se mostrará cuando el equipo la revise."));
    }

    @Operation(summary = "Quitar una foto de mi reseña de un lugar")
    @DeleteMapping("/api/v1/mi/lugares/resenas/{id}/fotos/{medioId}")
    public ApiResponse<Void> quitarFotoDeResena(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                                @PathVariable UUID medioId) {
        servicio.quitarFotoDeResena(Actor.de(jwt).usuarioId(), id, medioId);
        return ApiResponses.ok(null);
    }

    @Operation(summary = "Mis fotos sueltas de un lugar, con su estado de revisión")
    @GetMapping("/api/v1/mi/lugares/{lugarId}/fotos")
    public ApiResponse<List<MiFotoLugarDto>> misFotos(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID lugarId) {
        return ApiResponses.ok(servicio.misFotos(Actor.de(jwt).usuarioId(), lugarId));
    }

    @Operation(summary = "Subir una foto al lugar sin reseña (ya subida y confirmada; queda pendiente de revisión)")
    @PostMapping("/api/v1/mi/lugares/{lugarId}/fotos")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<List<MiFotoLugarDto>> subirFoto(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID lugarId,
                                                       @Valid @RequestBody FotoEntradaDto cuerpo) {
        return ApiResponses.ok(servicio.subirFoto(Actor.de(jwt).usuarioId(), lugarId, cuerpo.medioId()),
                List.of("¡Gracias! La foto se mostrará cuando el equipo la revise."));
    }

    @Operation(summary = "Quitar una de mis fotos sueltas de un lugar")
    @DeleteMapping("/api/v1/mi/lugares/{lugarId}/fotos/{medioId}")
    public ApiResponse<Void> quitarFoto(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID lugarId,
                                        @PathVariable UUID medioId) {
        servicio.quitarFoto(Actor.de(jwt).usuarioId(), lugarId, medioId);
        return ApiResponses.ok(null);
    }
}
