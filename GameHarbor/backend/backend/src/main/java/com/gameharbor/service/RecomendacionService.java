package com.gameharbor.service;

import com.gameharbor.exception.ApiException;
import com.gameharbor.model.dto.TiendaDtos.HistorialRequest;
import com.gameharbor.model.dto.TiendaDtos.RecomendacionDto;
import com.gameharbor.model.entity.HistorialVista;
import com.gameharbor.repository.BibliotecaRepository;
import com.gameharbor.repository.HistorialVistaRepository;
import com.gameharbor.repository.JuegoRepository;
import com.gameharbor.repository.RecomendacionRepository;
import com.gameharbor.repository.UsuarioRepository;
import com.gameharbor.util.Mapper;
import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class RecomendacionService {

    private final RecomendacionRepository recomendaciones;
    private final HistorialVistaRepository historial;
    private final JuegoRepository juegos;
    private final UsuarioRepository usuarios;
    private final BibliotecaRepository biblioteca;
    private final RestClient modelo;

    public RecomendacionService(RecomendacionRepository recomendaciones, HistorialVistaRepository historial,
                                JuegoRepository juegos, UsuarioRepository usuarios, BibliotecaRepository biblioteca,
                                @Value("${ML_API_URL:http://127.0.0.1:5000}") String mlUrl) {
        this.recomendaciones = recomendaciones;
        this.historial = historial;
        this.juegos = juegos;
        this.usuarios = usuarios;
        this.biblioteca = biblioteca;
        var requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(800);
        requestFactory.setReadTimeout(1500);
        this.modelo = mlUrl.isBlank() ? null
                : RestClient.builder().baseUrl(mlUrl).requestFactory(requestFactory).build();
    }

    @Transactional(readOnly = true)
    public List<RecomendacionDto> para(Integer usuarioId, int limite) {
        int n = Math.max(1, Math.min(limite, 30));
        Set<Integer> comprados = biblioteca.findByUsuario(usuarioId).stream()
                .map(item -> item.getJuego().getId()).collect(Collectors.toSet());
        var usuario = usuarios.findById(usuarioId).orElseThrow(() -> ApiException.notFound("Usuario no encontrado"));
        var resultados = consultarModelo(usuarioId, n, comprados, usuario.getSaldo());
        if (!resultados.isEmpty()) return resultados;

        return recomendaciones.topParaUsuario(usuarioId, PageRequest.of(0, n)).stream()
                .filter(r -> "DISPONIBLE".equals(r.getJuego().getEstado()) && !comprados.contains(r.getJuego().getId()))
                .map(r -> new RecomendacionDto(Mapper.juegoResumen(r.getJuego()), r.getPuntaje(), r.getOrigen()))
                .toList();
    }

    private List<RecomendacionDto> consultarModelo(Integer usuarioId, int limite, Set<Integer> comprados,
                                                   BigDecimal saldo) {
        if (modelo == null) return List.of();
        Predicciones respuesta;
        try {
            respuesta = modelo.post().uri("/recommend").contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("usuario_id", usuarioId, "top_n", limite, "juegos_comprados", comprados,
                                 "saldo", saldo))
                    .retrieve().body(Predicciones.class);
        } catch (RestClientException ex) {
            return List.of();
        }
        if (respuesta == null || respuesta.recomendaciones() == null) return List.of();
        return respuesta.recomendaciones().stream()
                .filter(Objects::nonNull)
                .filter(p -> p.juegoId() != null && p.puntaje() != null && !comprados.contains(p.juegoId()))
                .flatMap(p -> juegos.findById(p.juegoId()).stream()
                        .filter(j -> "DISPONIBLE".equals(j.getEstado()))
                        .map(j -> new RecomendacionDto(Mapper.juegoResumen(j), p.puntaje(), "ML")))
                .limit(limite)
                .toList();
    }

    private record Predicciones(List<Prediccion> recomendaciones) {}
    private record Prediccion(@JsonProperty("juego_id") Integer juegoId, BigDecimal puntaje) {}

    @Transactional
    public void registrarVista(Integer usuarioId, HistorialRequest req) {
        if (!juegos.existsById(req.juegoId())) throw ApiException.notFound("Juego no encontrado");
        HistorialVista h = new HistorialVista();
        h.setUsuario(usuarios.getReferenceById(usuarioId));
        h.setJuego(juegos.getReferenceById(req.juegoId()));
        h.setSegundos(req.segundos());
        h.setOrigen(req.origen());
        historial.save(h);
    }
}
