USE [GameHarbor];
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRANSACTION;

IF NOT EXISTS (SELECT 1 FROM dbo.DESARROLLADOR WHERE DESARROLLADOR_NOMBRE = N'Rockstar North')
    INSERT dbo.DESARROLLADOR (DESARROLLADOR_NOMBRE, DESARROLLADOR_PAIS, DESARROLLADOR_SITIO_WEB)
    VALUES (N'Rockstar North', N'Reino Unido', N'https://www.rockstargames.com/games/vicecity');

IF NOT EXISTS (SELECT 1 FROM dbo.DESARROLLADOR WHERE DESARROLLADOR_NOMBRE = N'Psyonix LLC')
    INSERT dbo.DESARROLLADOR (DESARROLLADOR_NOMBRE)
    VALUES (N'Psyonix LLC');

IF NOT EXISTS (SELECT 1 FROM dbo.DESARROLLADOR WHERE DESARROLLADOR_NOMBRE = N'EA Black Box')
    INSERT dbo.DESARROLLADOR (DESARROLLADOR_NOMBRE, DESARROLLADOR_PAIS)
    VALUES (N'EA Black Box', N'Canadá');

INSERT dbo.JUEGO (JUEGO_TITULO, JUEGO_DESCRIPCION, JUEGO_PRECIO, JUEGO_FECHA_LANZAMIENTO,
                 JUEGO_IMAGEN_URL, JUEGO_REQUIERE_CLOUD, JUEGO_ESTADO, DESARROLLADOR_ID)
SELECT nuevos.titulo, nuevos.descripcion, nuevos.precio, nuevos.fecha, nuevos.imagen,
       nuevos.cloud, N'DISPONIBLE', d.DESARROLLADOR_ID
FROM (VALUES
    (N'Grand Theft Auto: Vice City',
     N'Edición original de 2002 desarrollada por Rockstar North y publicada por Rockstar Games para PlayStation 2. En 1986, Tommy Vercetti llega a Vice City, una ciudad ficticia inspirada en Miami. Tras una operación fallida, recorre un mundo abierto de barrios, playas y clubes, tomando el control de negocios y abriéndose paso entre bandas rivales. Incluye una campaña para un jugador, conducción y emisoras de radio. La versión de navegador se abre en un sitio externo.',
     49.99, CONVERT(date, '20021027'), N'/games/vice-city.jpg', 1, N'Rockstar North'),
    (N'Rocket League',
     N'Juego gratuito de Psyonix en el que equipos de coches propulsados compiten para marcar goles. La ficha enlaza a la descarga oficial y ofrece RocketGoal como alternativa independiente para jugar en el navegador.',
     5.00, NULL, N'/games/rocket-league.jpg', 0, N'Psyonix LLC'),
    (N'Need for Speed: Most Wanted (2005)',
     N'Clásico de carreras urbanas de EA Black Box. Recorre Rockport, compite contra los pilotos de la Blacklist y personaliza tus coches. Incluye el BMW M3 GTR de la edición original. El acceso de navegador se abre en Most Wanted Online, un proyecto externo.',
     25.99, CONVERT(date, '20051116'), N'/games/most-wanted-race.webp', 0, N'EA Black Box')
) nuevos(titulo, descripcion, precio, fecha, imagen, cloud, desarrollador)
JOIN dbo.DESARROLLADOR d ON d.DESARROLLADOR_NOMBRE = nuevos.desarrollador
WHERE NOT EXISTS (SELECT 1 FROM dbo.JUEGO j WHERE j.JUEGO_TITULO = nuevos.titulo);

UPDATE dbo.JUEGO
SET JUEGO_PRECIO = 49.99
WHERE JUEGO_TITULO = N'Grand Theft Auto: Vice City'
  AND DESARROLLADOR_ID = (SELECT DESARROLLADOR_ID FROM dbo.DESARROLLADOR WHERE DESARROLLADOR_NOMBRE = N'Rockstar North')
  AND JUEGO_PRECIO <> 49.99;

UPDATE dbo.JUEGO
SET JUEGO_PRECIO = 5.00
WHERE JUEGO_TITULO = N'Rocket League'
  AND DESARROLLADOR_ID = (SELECT DESARROLLADOR_ID FROM dbo.DESARROLLADOR WHERE DESARROLLADOR_NOMBRE = N'Psyonix LLC')
  AND JUEGO_PRECIO <> 5.00;

UPDATE dbo.JUEGO
SET JUEGO_PRECIO = 25.99, JUEGO_IMAGEN_URL = N'/games/most-wanted-race.webp'
WHERE JUEGO_TITULO = N'Need for Speed: Most Wanted (2005)'
  AND DESARROLLADOR_ID = (SELECT DESARROLLADOR_ID FROM dbo.DESARROLLADOR WHERE DESARROLLADOR_NOMBRE = N'EA Black Box')
  AND (JUEGO_PRECIO <> 25.99 OR JUEGO_IMAGEN_URL IS NULL OR JUEGO_IMAGEN_URL <> N'/games/most-wanted-race.webp');

UPDATE dbo.JUEGO
SET JUEGO_ESTADO = N'NO_DISPONIBLE'
WHERE JUEGO_TITULO IN (N'Abisal Aurora', N'Solstice Drift')
  AND JUEGO_ESTADO <> N'NO_DISPONIBLE';

INSERT dbo.JUEGO_CATEGORIA (JUEGO_ID, CATEGORIA_ID)
SELECT j.JUEGO_ID, c.CATEGORIA_ID
FROM (VALUES
    (N'Grand Theft Auto: Vice City', N'Acción'),
    (N'Grand Theft Auto: Vice City', N'Aventura'),
    (N'Rocket League', N'Deportes'),
    (N'Need for Speed: Most Wanted (2005)', N'Deportes')
) asignaciones(titulo, categoria)
JOIN dbo.JUEGO j ON j.JUEGO_TITULO = asignaciones.titulo
JOIN dbo.CATEGORIA c ON c.CATEGORIA_NOMBRE = asignaciones.categoria
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.JUEGO_CATEGORIA jc
    WHERE jc.JUEGO_ID = j.JUEGO_ID AND jc.CATEGORIA_ID = c.CATEGORIA_ID
);

COMMIT TRANSACTION;
GO
