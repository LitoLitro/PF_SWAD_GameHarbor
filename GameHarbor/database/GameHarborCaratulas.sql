USE [GameHarbor];
GO
SET NOCOUNT ON;

UPDATE j
SET JUEGO_IMAGEN_URL = caratula.url
FROM dbo.JUEGO j
JOIN (VALUES
    (N'Nimbus Runner', N'/games/nimbus-runner.jpg'),
    (N'Skyforge Arena', N'/games/skyforge-arena.jpg'),
    (N'Pixel Horizonte', N'/games/pixel-horizonte.jpg'),
    (N'Orbital Tactics', N'/games/orbital-tactics.jpg'),
    (N'Indie Nova', N'/games/indie-nova.jpg')
) caratula(titulo, url) ON caratula.titulo = j.JUEGO_TITULO
WHERE j.JUEGO_IMAGEN_URL IS NULL OR j.JUEGO_IMAGEN_URL = N'';
GO
