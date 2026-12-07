# Trafic Live au Cameroun

Sur Android et iOS, appuyez sur **Signaler un incident**, touchez la route sur la carte, puis indiquez le type d’incident, le nom de la route ou un repère et la durée estimée en minutes.

Une photo prise avec la caméra est obligatoire pour publier. Pour retirer un incident déjà résolu, sélectionnez-le sur la carte ou dans la liste, appuyez sur **Retirer le signalement**, puis prenez une nouvelle photo avant de confirmer. L’application ouvre directement la caméra et demande son autorisation au premier usage.

Les appareils connectés au même serveur partagent les signalements. La carte et la liste se rafraîchissent toutes les deux minutes, au retour dans l’application et à la demande. Les signalements disparaissent lorsque leur durée estimée est écoulée.

## Démarrage

1. Installez les dépendances avec `npm ci`.
2. Dans le terminal du serveur, renseignez `OPENAI_API_KEY` dans l’environnement, puis lancez `npm run server` (Node.js 24).
3. Dans un second terminal PowerShell, renseignez l’adresse IP locale de l’ordinateur qui lance l’API, puis démarrez Expo.

```powershell
$env:EXPO_PUBLIC_TRAFFIC_API_URL = 'http://192.168.1.10:3001'
npm start
```

Remplacez l’adresse IP d’exemple par celle de votre ordinateur. Pour tester avec Expo Go, connectez le téléphone au même réseau et scannez le QR code. Le téléphone doit pouvoir joindre le port 3001.

À la publication, le serveur transmet la photo et le critère du type choisi à l’API OpenAI. Il refuse les photos hors sujet ou ambiguës et suspend la publication si la vérification est indisponible. La clé reste côté serveur. `TRAFFIC_VISION_MODEL` permet de changer le modèle par défaut (`gpt-4.1-mini`). Le retrait exige toujours une photo de la route dégagée.

Le serveur conserve les signalements et leurs photos, y compris les preuves de retrait, dans `data/incidents.json`. En hébergement, configurez l’adresse HTTPS du serveur dans `EXPO_PUBLIC_TRAFFIC_API_URL` et placez le fichier sur un volume persistant via `TRAFFIC_DATA_FILE`. Lancez un seul processus serveur par fichier de données. `PORT` permet de changer le port d’écoute.
