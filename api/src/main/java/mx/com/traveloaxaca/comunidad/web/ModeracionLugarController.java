package mx.com.traveloaxaca.comunidad.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import mx.com.traveloaxaca.comun.api.ApiResponse;
import mx.com.traveloaxaca.comun.api.ApiResponses;
import mx.com.traveloaxaca.comun.api.Pagina;
import mx.com.traveloaxaca.comunidad.dto.ComunidadDtos.MotivoDto;
import mx.com.traveloaxaca.comunidad.dto.ComunidadLugarDtos.ColaLugarItemDto;
import mx.com.traveloaxaca.comunidad.servicio.ModeracionLugarServicio;
import mx.com.traveloaxaca.negocios.servicio.Actor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Moderación de reseñas y fotos de lugares para admin y editor (protegida por /api/v1/revision/**). */
@RestController
@RequestMapping("/api/v1/revision/lugares")
@Tag(name = "Revisión · lugares")
public class ModeracionLugarController {

    private final ModeracionLugarServicio servicio;

    public ModeracionLugarController(ModeracionLugarServicio servicio) {
        this.servicio = servicio;
    }

    @Operation(summary = "Cola de reseñas y fotos de lugares (tipo: resena_lugar o foto_lugar)")
    @GetMapping("/cola")
    public ApiResponse<Pagina<ColaLugarItemDto>> cola(@RequestParam(required = false) String tipo,
                                                      @RequestParam(required = false) Integer pagina,
                                                      @RequestParam(required = false) Integer tamano) {
        return ApiResponses.ok(servicio.cola(tipo, pagina, tamano));
    }

    @Operation(summary = "Publicar una reseña de lugar")
    @PostMapping("/resenas/{id}/publicar")
    public ApiResponse<Void> publicar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        servicio.publicarResena(Actor.de(jwt), id);
        return ApiResponses.ok(null);
    }

    @Operation(summary = "Ocultar una reseña de lugar")
    @PostMapping("/resenas/{id}/ocultar")
    public ApiResponse<Void> ocultar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        servicio.ocultarResena(Actor.de(jwt), id);
        return ApiResponses.ok(null);
    }

    @Operation(summary = "Rechazar una reseña de lugar")
    @PostMapping("/resenas/{id}/rechazar")
    public ApiResponse<Void> rechazar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        servicio.rechazarResena(Actor.de(jwt), id);
        return ApiResponses.ok(null);
    }

    @Operation(summary = "Aprobar una foto de lugar")
    @PostMapping("/fotos/{medioId}/aprobar")
    public ApiResponse<Void> aprobarFoto(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID medioId) {
        servicio.aprobarFoto(Actor.de(jwt), medioId);
        return ApiResponses.ok(null);
    }

    @Operation(summary = "Rechazar una foto de lugar (con motivo)")
    @PostMapping("/fotos/{medioId}/rechazar")
    public ApiResponse<Void> rechazarFoto(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID medioId,
                                          @Valid @RequestBody MotivoDto cuerpo) {
        servicio.rechazarFoto(Actor.de(jwt), medioId, cuerpo.motivo());
        return ApiResponses.ok(null);
    }
}
