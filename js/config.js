// Deployment settings for the PSB portal. The portal always works against the
// SportsIntelligence (Academy Assessment) backend; set where that backend is:
//   apiBase   origin of the assetmgmt service, e.g. 'https://<assetmgmt host>' ('' = same origin as this page)
//   pollMs    how often to pick up changes from other devices (default 15000)
window.PSB_CONFIG=window.PSB_CONFIG||{apiBase:'http://127.0.0.1:4501'}; // LOCAL backend for testing. Staging: https://stg.visist.ai · Production: https://api-prod.visist.ai
