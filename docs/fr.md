# Snapmaker

Suivez une imprimante 3D, CNC ou laser Snapmaker depuis Gladys, entièrement sur votre réseau local.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Snapmaker** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

1. Activez le Wi-Fi de la machine et notez son adresse IP (Réglages > Wi-Fi sur l'écran tactile).
2. Dans l'onglet **Configuration**, saisissez-la dans **Adresse de la machine** et enregistrez.
3. Lancez **Se connecter à la machine**, puis acceptez la demande sur l'écran tactile de la machine.
4. Lancez **Tester la connexion** : l'état de la machine s'affiche.
5. Facultatif : modifiez l'intervalle de rafraîchissement (30 s par défaut, 10 s minimum).

## Utilisation

L'intégration crée un appareil **Snapmaker** avec : état, progression, température de la buse, température du plateau chauffant, temps restant, nom du fichier et porte du caisson. Tout est lu en local via l'API HTTP des machines Snapmaker 2.0 (port 8080) : pas de cloud, pas de compte. Le jeton d'appairage est conservé dans le volume de données de l'intégration. Si la machine est éteinte ou injoignable, l'état de connexion passe en erreur jusqu'à sa réponse.

## Scènes et tableaux de bord

- **Déclencheurs** : _Travail démarré_, _Travail terminé_ (un arrêt manuel ne compte pas) et _Filament épuisé_, avec le nom du fichier en variable.
- **Actions** : _Rafraîchir l'état de la machine_, _Mettre le travail en pause_ et _Reprendre le travail_.
- **Widget** : _État du Snapmaker_ affiche l'état, la progression, les températures et un bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-snapmaker/issues).
