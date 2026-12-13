// Strings shared by every screen: app, settings, board, controls, free play, files.
export const common = {
  app: {
    title: 'Ticket Royal',
  },
  // Title screen (D-031). The game's name, chosen by the owner: the mascot is a ticket.
  splash: {
    title: 'Ticket Royal',
    tagline: 'Les visiteurs arrivent. Tes chapiteaux sont prêts ?',
    scene: 'La fête foraine du parc',
    play: 'Jouer',
  },
  ui: {
    home: 'Accueil',
    back: 'Retour',
    starsLabel_one: '{{count}} étoile',
    starsLabel_other: '{{count}} étoiles',
  },
  settings: {
    title: 'Réglages',
    board: 'Plateau',
    views: { flat: 'À plat', iso: 'Isométrique' },
    colorblind: 'Mode daltonien',
    autoCross: 'Croix automatiques',
    timer: 'Chrono',
  },
  board: {
    label: 'Grille de {{size}} × {{size}}',
  },
  fullscreen: {
    enter: 'Plein écran',
    exit: 'Quitter le plein écran',
  },
  controls: {
    size: 'Taille',
    seed: 'Graine',
    seedPlaceholder: 'aléatoire',
    generate: 'Générer',
    random: 'Grille au hasard',
    cancel: 'Annuler la génération',
    generating: 'Génération… essai {{attempt}}, {{checks}} vérifications',
    failed: 'Échec : aucune grille à solution unique trouvée dans la limite d’essais. Essaie une autre graine.',
    undo: 'Annuler',
    redo: 'Rétablir',
    reset: 'Recommencer',
    palette: 'Voir les couleurs',
  },
  game: {
    levelInfo: '{{size}} × {{size}} · graine {{seed}}',
    won: 'Bravo, grille résolue !',
    say: {
      oops: 'Attention : deux reines se gênent (en rouge).',
    },
    help: 'Un appui : croix. Deux appuis rapides : reine. Un appui sur une croix ou une reine : effacer. Glisser : plusieurs croix. Cadre rouge : ligne, colonne ou zone sans place possible pour une reine.',
  },
  files: {
    export: 'Exporter la grille',
    import: 'Importer une grille',
    imported: '{{size}} × {{size}} — importée',
    errors: {
      'invalid-json': 'Fichier illisible : ce n’est pas du JSON valide.',
      'wrong-format': 'Ce fichier n’est pas une grille Queens.',
      'unsupported-version': 'Version de fichier non prise en charge.',
      'size-out-of-range': 'Taille non prise en charge (de 4 à 16).',
      'wrong-cell-count': 'Le nombre de cases ne correspond pas à la taille.',
      'bad-region-id': 'Numéro de zone invalide.',
      'missing-region': 'Il manque des zones : il en faut autant que de lignes.',
      'disconnected-region': 'Une zone est coupée en plusieurs morceaux.',
      'no-solution': 'Cette grille n’a aucune solution.',
      'several-solutions': 'Cette grille a plusieurs solutions.',
      'too-hard': 'Impossible de prouver que la solution est unique (trop long).',
      'bad-styles': 'Les couleurs choisies dans le fichier sont invalides.',
    },
  },
} as const
