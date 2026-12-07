# Trafic Live au Cameroun

Sur Android et iOS, appuyez sur **Signaler un incident**, touchez la route sur la carte, puis indiquez le type d’incident, le nom de la route ou un repère et la durée estimée en minutes.

Les appareils connectés au même serveur partagent les signalements. La carte et la liste se rafraîchissent toutes les deux minutes, au retour dans l’application et à la demande. Les signalements disparaissent lorsque leur durée estimée est écoulée.

## Démarrage

1. Installez les dépendances avec `npm ci`.
2. Lancez l’API dans un terminal avec `npm run server` (Node.js 24).
3. Dans un second terminal PowerShell, renseignez l’adresse IP locale de l’ordinateur qui lance l’API, puis démarrez Expo.

```powershell
$env:EXPO_PUBLIC_TRAFFIC_API_URL = 'http://192.168.1.10:3001'
npm start
```

Remplacez l’adresse IP d’exemple par celle de votre ordinateur. Pour tester avec Expo Go, connectez le téléphone au même réseau et scannez le QR code. Le téléphone doit pouvoir joindre le port 3001.

Le serveur conserve les signalements dans `data/incidents.json`. En hébergement, configurez l’adresse HTTPS du serveur dans `EXPO_PUBLIC_TRAFFIC_API_URL` et placez le fichier sur un volume persistant via `TRAFFIC_DATA_FILE`. Lancez un seul processus serveur par fichier de données. `PORT` permet de changer le port d’écoute.
