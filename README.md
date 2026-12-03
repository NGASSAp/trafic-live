# Trafic Live — prototype

Application mobile (Android + iOS, React Native / Expo) : une carte qui affiche
**où exactement** ça bloque, mise à jour **toutes les 2 minutes**.

- Tronçons colorés selon la gravité (jaune → orange → rouge)
- Routes bloquées en rouge foncé pointillé ⛔
- Déviations proposées en vert pointillé
- Accidents 💥, travaux 🚧, embouteillages 🚗
- Bouton « Tester un trajet » : liste les incidents sur le parcours + déviation
- Compte à rebours avant la prochaine mise à jour, rafraîchissement au retour dans l'app

## Lancer le prototype

```bash
npx create-expo-app@latest trafic-live-tmp
# Copie App.js et le dossier src/ de ce projet dans trafic-live-tmp (remplace App.js)
cd trafic-live-tmp
npx expo install react-native-maps expo-location
npx expo start
```

Scanne le QR code avec l'app **Expo Go** sur ton téléphone.
(Le prototype utilise des données **simulées** : elles changent toutes les 2 minutes.)

## Structure

```
App.js                      écran principal (carte, marqueurs, tronçons, déviations)
src/config.js               fréquence de MAJ, choix du fournisseur de données, clé API
src/theme.js                couleurs / icônes
src/hooks/useTraffic.js     polling toutes les 2 min + compte à rebours
src/services/
  trafficService.js         aiguille vers mock ou API réelle
  mockProvider.js           incidents simulés (prototype)
  tomtomProvider.js         vraie API TomTom (non testée, à vérifier)
  routing.js                « quels incidents sont sur mon trajet ? »
  demoRoute.js              trajet de démo
src/components/             LiveStatus, IncidentList, RouteBanner
```

## Passer à une vraie API (étape 2)

1. Crée un compte sur developer.tomtom.com et récupère une clé.
2. Dans `src/config.js` : `PROVIDER: 'tomtom'` et `TOMTOM_KEY: '...'`.
3. Vérifie le format de la réponse dans la doc *Traffic Incident Details* et ajuste
   `tomtomProvider.js` si besoin (je n'ai pas pu l'exécuter).
4. **Déviations** : l'API d'incidents n'en fournit pas. Il faudra appeler une API de
   routage (ex. TomTom Calculate Route avec `avoid` / trafic en temps réel) et remplir
   `incident.detour` + `incident.detourLabel`.
5. **Trajet réel** : remplacer `DEMO_ROUTE` par un itinéraire calculé (départ/arrivée
   saisis par l'utilisateur).
6. **Clé API** : ne la laisse pas dans l'app en production ; passe par un petit serveur.

## Limites à connaître

- 2 minutes en continu = beaucoup d'appels : surveille les quotas gratuits de l'API.
- Les mises à jour en arrière-plan (app fermée / notifications) demandent un build natif
  et un back-end ; non inclus ici.
- Pour publier (stores) : build EAS, plugin `expo-location` dans `app.json`, et clé
  Google Maps pour Android.
