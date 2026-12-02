interface ExternalGame {
  playUrl: string;
  playLabel: string;
  notice: string;
  officialUrl?: string;
  officialLabel?: string;
}

const externalGames = new Map<string, ExternalGame>([
  ['Grand Theft Auto: Vice City', {
    playUrl: 'https://gtavc.armdev.cn/',
    playLabel: 'Jugar en la nube',
    officialUrl: 'https://www.rockstargames.com/games/vicecity',
    officialLabel: 'Ficha oficial de Rockstar Games',
    notice: 'Vice City se abre en una pestaña nueva en un sitio externo.',
  }],
  ['Rocket League', {
    playUrl: 'https://rocketgoal.io/',
    playLabel: 'Jugar a RocketGoal',
    officialUrl: 'https://store.epicgames.com/p/rocket-league',
    officialLabel: 'Descargar Rocket League en Epic Games',
    notice: 'RocketGoal es un juego independiente de fútbol con coches que se abre en el navegador.',
  }],
  ['Need for Speed: Most Wanted (2005)', {
    playUrl: 'https://web.nfsmwo.com/',
    playLabel: 'Jugar en el navegador',
    notice: 'La edición de 2005 se abre en Most Wanted Online, un sitio externo.',
  }],
]);

export function findExternalGame(title: string | undefined) {
  return title ? externalGames.get(title) : undefined;
}
