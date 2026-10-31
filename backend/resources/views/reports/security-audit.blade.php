<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Rapport d'audit de sécurité — Desby</title>
<style>
  @page { margin: 0; }
  * { font-family: 'DejaVu Sans', sans-serif; }
  body { margin: 0; color: #0B1A33; font-size: 9.4px; line-height: 1.45; }
  .cover { background: #6B1D2F; color: #fff; padding: 56px 52px 44px; height: 330px; }
  .cover .brand { font-size: 13px; font-weight: bold; letter-spacing: 2px; margin-bottom: 90px; }
  .cover h1 { font-size: 30px; line-height: 1.15; margin: 0 0 10px; }
  .cover .sub { font-size: 12.5px; opacity: .85; }
  .metawrap { padding: 22px 52px 0; }
  .meta { width: 100%; }
  .meta td { padding: 5px 0; border-bottom: 1px solid #E3F2E7; vertical-align: top; font-size: 10px; }
  .meta td.k { width: 30%; color: #55607a; text-transform: uppercase; font-size: 8px; letter-spacing: 1px; font-weight: bold; }
  .page { padding: 34px 52px 52px; }
  .pb { page-break-before: always; }
  h2 { font-size: 15px; color: #6B1D2F; margin: 0 0 4px; }
  h2 + .lead { color: #55607a; margin: 0 0 14px; font-size: 10px; }
  h3 { font-size: 11.5px; margin: 20px 0 6px; color: #0B1A33; }
  p { margin: 0 0 8px; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #E3F2E7; text-align: left; padding: 6px 8px; font-size: 8px; text-transform: uppercase; letter-spacing: .5px; }
  td { padding: 5.5px 8px; border-bottom: 1px solid #E3F2E7; vertical-align: top; }
  tr { page-break-inside: avoid; }
  .kpis { width: 100%; margin: 6px 0 16px; }
  .kpis td { border: 0; padding: 0 8px 0 0; width: 25%; }
  .kpi { background: #F3FAF5; border-radius: 6px; padding: 11px 12px; }
  .kpi .v { font-size: 22px; font-weight: bold; color: #6B1D2F; }
  .kpi .l { font-size: 8px; color: #55607a; margin-top: 2px; }
  .tag { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 7.5px; font-weight: bold; text-transform: uppercase; letter-spacing: .4px; color: #fff; }
  .t-high { background: #b3261e; } .t-mid { background: #d98a00; } .t-low { background: #5b6b8c; } .t-ok { background: #1F7A4D; }
  .t-p1 { background: #b3261e; } .t-p2 { background: #d98a00; } .t-p3 { background: #5b6b8c; }
  .box { background: #FCEBCF; border-left: 4px solid #F2A33A; padding: 10px 12px; border-radius: 4px; margin: 12px 0; }
  .box.red { background: #FBE9E7; border-color: #b3261e; }
  .box.green { background: #E3F2E7; border-color: #1F7A4D; }
  .muted { color: #6a7388; }
  code { font-family: 'DejaVu Sans Mono', monospace; background: #F3FAF5; padding: 1px 4px; border-radius: 3px; font-size: 8.6px; color: #6B1D2F; }
  pre { font-family: 'DejaVu Sans Mono', monospace; background: #0B1A33; color: #E3F2E7; padding: 10px 12px; border-radius: 6px; font-size: 8.2px; line-height: 1.55; margin: 6px 0 10px; white-space: pre-wrap; }
  .ck { width: 14px; font-size: 13px; color: #6B1D2F; }
  .foot { position: fixed; bottom: 16px; left: 52px; right: 52px; font-size: 7.5px; color: #8a93a6; border-top: 1px solid #E3F2E7; padding-top: 6px; }
  ul { margin: 4px 0 8px 14px; padding: 0; } li { margin-bottom: 3px; }
</style>
</head>
<body>

{{-- ================= COUVERTURE ================= --}}
<div class="cover">
  <div class="brand">DESBY.</div>
  <h1>Rapport d'audit<br>de sécurité</h1>
  <div class="sub">Plateforme de mise en relation clients / artisans — Côte d'Ivoire</div>
</div>
<div class="metawrap"><table class="meta">
  <tr><td class="k">Date de l'audit</td><td>21 octobre 2026</td></tr>
  <tr><td class="k">Destinataire</td><td>GRAH DESIRE JEAN IVAN — Développeur Fullstack Web &amp; Mobile</td></tr>
  <tr><td class="k">Périmètre</td><td>API Laravel (backend), application React (frontend), dépendances PHP et JavaScript, configuration, environnement de développement local</td></tr>
  <tr><td class="k">Méthode</td><td>Revue du code source + plus de 130 tests d'attaque automatisés contre l'API locale (accès sans connexion, rôles, accès aux données d'autrui, injections, fichiers, force brute, fuites d'informations, jetons, en-têtes HTTP) + audit des dépendances</td></tr>
  <tr><td class="k">Réalisé par</td><td>Claude (assistant IA), à la demande du développeur, sur sa machine uniquement</td></tr>
  <tr><td class="k">Version auditée</td><td>Code du dossier <code>desby/</code> (backend Laravel 13, frontend React + Vite)</td></tr>
</table></div>

<div class="page pb">
  <h2 style="margin-top:6px">Synthèse en deux minutes</h2>
  <p class="lead" style="color:#55607a">Ce qu'il faut retenir avant de lire le détail.</p>

  <table class="kpis"><tr>
    <td><div class="kpi"><div class="v">130+</div><div class="l">tests et contrôles réalisés</div></div></td>
    <td><div class="kpi"><div class="v">2</div><div class="l">failles de gravité élevée (corrigées)</div></div></td>
    <td><div class="kpi"><div class="v">11</div><div class="l">autres failles corrigées</div></div></td>
    <td><div class="kpi"><div class="v">7</div><div class="l">actions à faire avant la mise en ligne</div></div></td>
  </tr></table>

  <div class="box green"><b>Bonne nouvelle :</b> la structure de sécurité de l'application est saine. Aucun accès sans connexion, aucune élévation de privilèges, aucun accès aux données d'un autre utilisateur, aucune injection SQL ni XSS n'ont pu être provoqués. Les 72 contrôles d'accès passent tous.</div>
  <div class="box red"><b>À savoir :</b> l'audit a trouvé deux failles sérieuses (fuite des emails et téléphones, lien piégé dans la messagerie) ainsi que plusieurs faiblesses moyennes. <b>Toutes ont été corrigées dans le code et retestées.</b> En revanche, plusieurs points ne dépendent pas du code mais de la configuration du serveur et de vos pratiques (section 3) : ils sont à traiter <b>avant la mise en ligne</b>.</div>

  <h3>Verdict</h3>
  <table>
    <tr><th style="width:30%">Question</th><th>Réponse</th></tr>
    <tr><td>L'application peut-elle être mise en ligne telle quelle ?</td><td><b>Pas encore.</b> Le code est prêt, mais la liste « À faire par vous — priorité 1 » (section 3) doit être traitée : mode debug, HTTPS, secret du webhook de paiement, mots de passe de démonstration, dépôt git.</td></tr>
    <tr><td>Les données des utilisateurs sont-elles protégées ?</td><td><b>Oui, après correction.</b> Un visiteur ne voit plus aucun email ni téléphone. Chaque utilisateur n'accède qu'à ses propres données.</td></tr>
    <tr><td>Peut-on voler un compte ?</td><td><b>Beaucoup plus difficilement.</b> Les essais de mot de passe sont limités à 5 par minute et par compte, les sessions expirent après 30 jours, et le lien piégé de la messagerie est supprimé.</td></tr>
    <tr><td>Peut-on tricher sur les paiements ?</td><td><b>Pas si le secret du webhook est configuré.</b> Sans ce secret, un faux « paiement réussi » active un abonnement (reproduit en local). C'est l'action n°3 de la priorité 1.</td></tr>
  </table>
</div>

{{-- ================= SOLIDE ================= --}}
<div class="page pb">
  <h2>1. Ce qui est solide</h2>
  <p class="lead">Tests réalisés avec succès : l'attaquant échoue.</p>
  <table>
    <tr><th style="width:26%">Domaine</th><th>Ce qui a été testé</th><th style="width:13%">Résultat</th></tr>
    <tr><td>Accès sans connexion</td><td>20 routes protégées appelées sans jeton (profil, réservations, messages, paiements, administration, export PDF…).</td><td><span class="tag t-ok">20/20 refusées</span></td></tr>
    <tr><td>Cloisonnement des rôles</td><td>Un client et un artisan essaient d'appeler 9 routes d'administration, les routes de l'autre rôle, et de réserver à la place d'un client.</td><td><span class="tag t-ok">Tout refusé</span></td></tr>
    <tr><td>Accès aux données d'autrui</td><td>Lire ou modifier la réservation, la conversation, la facture PDF, le portfolio, l'avis ou la notification d'un autre utilisateur ; répondre à l'offre de prix d'un tiers.</td><td><span class="tag t-ok">Tout refusé (403)</span></td></tr>
    <tr><td>Élévation de privilèges</td><td>S'inscrire avec <code>role=admin</code>, injecter <code>is_verified</code>, <code>is_approved</code>, une note ou un email via la mise à jour du profil ; acheter une offre destinée à l'autre public.</td><td><span class="tag t-ok">Tout ignoré / refusé</span></td></tr>
    <tr><td>Injections SQL et de code</td><td>Plus de 100 requêtes piégées sur les filtres de recherche (<code>' OR 1=1</code>, <code>UNION SELECT</code>, <code>SLEEP(5)</code>, <code>../../etc/passwd</code>…).</td><td><span class="tag t-ok">0 erreur, 0 fuite</span></td></tr>
    <tr><td>XSS (scripts injectés)</td><td>Revue du code : aucun <code>innerHTML</code>, <code>dangerouslySetInnerHTML</code> ni <code>eval</code>. React échappe tous les textes (noms, biographies, messages, avis).</td><td><span class="tag t-ok">Aucun point d'entrée</span></td></tr>
    <tr><td>Envoi de fichiers</td><td>Script PHP déguisé en .png, fichier .php, SVG avec JavaScript, HTML déguisé en .jpg, .exe, fichier de 3 Mo. Le serveur impose l'extension réelle du fichier.</td><td><span class="tag t-ok">Tous rejetés</span></td></tr>
    <tr><td>Fichiers sensibles</td><td><code>/.env</code>, <code>/vendor</code>, <code>/storage/logs</code>, <code>/.git</code>, <code>/artisan</code> demandés par le web.</td><td><span class="tag t-ok">404 partout</span></td></tr>
    <tr><td>Mots de passe</td><td>Hachage (bcrypt), politique de complexité (8 caractères, majuscule, minuscule, chiffre, symbole), jeton de réinitialisation haché et limité à 60 minutes, sessions révoquées après réinitialisation.</td><td><span class="tag t-ok">Conforme</span></td></tr>
    <tr><td>Déconnexion et suspension</td><td>Un jeton est invalide dès la déconnexion ; un compte suspendu perd toutes ses sessions immédiatement.</td><td><span class="tag t-ok">Conforme</span></td></tr>
    <tr><td>Webhook de paiement</td><td>Avec le secret configuré : signature absente ou fausse refusée (401), montant incohérent refusé, paiement déjà traité ignoré.</td><td><span class="tag t-ok">Conforme</span></td></tr>
  </table>
</div>

{{-- ================= CORRIGÉ ================= --}}
<div class="page pb">
  <h2>2. Failles trouvées et corrigées</h2>
  <p class="lead">Chaque faille a été reproduite avant correction, puis le test a été rejoué après correction.</p>

  <table>
    <tr><th style="width:9%">Gravité</th><th style="width:27%">Problème (ce que pouvait faire un attaquant)</th><th>Correction appliquée</th></tr>

    <tr><td><span class="tag t-high">Élevée</span></td>
      <td><b>Fuite des emails et téléphones.</b> N'importe quel visiteur, sans compte, voyait l'email et le téléphone de tous les artisans et de tous les clients ayant laissé un avis. Risque : harcèlement, démarchage, usurpation, non-conformité à la protection des données.</td>
      <td>Seuls le prénom, le nom, la photo, la ville et le rôle sont renvoyés (pages publiques, réservations, conversations, favoris). <i>Vérifié : plus aucun email ni téléphone.</i></td></tr>

    <tr><td><span class="tag t-high">Élevée</span></td>
      <td><b>Lien piégé dans la messagerie (XSS stocké).</b> Un utilisateur pouvait envoyer un message contenant un lien <code>javascript:…</code> déguisé en pièce jointe. En cliquant, la victime exécutait le script de l'attaquant dans l'application, avec possibilité de voler sa session.</td>
      <td>L'adresse et le type du fichier ne viennent plus jamais du client : ils sont déterminés par le serveur. Le site n'affiche en plus que des liens http(s). Les messages piégés du test ont été supprimés.</td></tr>

    <tr><td><span class="tag t-mid">Moyenne</span></td>
      <td><b>Force brute sur la connexion.</b> 51 essais de mot de passe passaient avant tout blocage : un attaquant pouvait tester des milliers de mots de passe par heure.</td>
      <td>5 essais par minute et par compte (6<sup>e</sup> bloqué, même avec le bon mot de passe), 30 par minute et par adresse IP.</td></tr>

    <tr><td><span class="tag t-mid">Moyenne</span></td>
      <td><b>Énumération des comptes.</b> « Mot de passe oublié » indiquait si un email était inscrit ou non, ce qui permet de dresser la liste des clients.</td>
      <td>Réponse identique dans tous les cas ; limitée à 3 demandes par minute (anti-bombardement d'emails).</td></tr>

    <tr><td><span class="tag t-mid">Moyenne</span></td>
      <td><b>Prix final imposé par le client.</b> En appelant l'API, un client pouvait fixer le prix final d'une intervention à 1 FCFA, faussant le chiffre d'affaires et les statistiques de l'artisan.</td>
      <td>Le prix final est toujours le prix convenu avec l'artisan.</td></tr>

    <tr><td><span class="tag t-mid">Moyenne</span></td>
      <td><b>Sessions sans expiration.</b> 31 jetons d'accès en base, aucun n'expirait jamais : un jeton volé restait valable éternellement.</td>
      <td>Expiration à 30 jours (testée : un jeton de 31 jours est refusé), 5 sessions maximum par compte, purge automatique chaque jour.</td></tr>

    <tr><td><span class="tag t-mid">Moyenne</span></td>
      <td><b>Dépendances vulnérables.</b> 21 avis de sécurité côté PHP (Guzzle, CommonMark, Laravel…) et 20 côté JavaScript, dont <code>axios</code> (utilisé par le site en production).</td>
      <td>PHP : mises à jour, plus aucun avis connu. JavaScript : 20 ramenés à 11 (les restants concernent des outils de compilation, voir section 3).</td></tr>

    <tr><td><span class="tag t-mid">Moyenne</span></td>
      <td><b>Faux paiement par webhook (si le secret est absent).</b> Reproduit en local : un appel non signé activait un abonnement payant et générait une facture.</td>
      <td>Hors environnement local ou de test, un webhook non signé est désormais refusé. <b>Action requise de votre part : définir le secret</b> (section 3). Les références de paiement sont aussi devenues aléatoires.</td></tr>

    <tr><td><span class="tag t-low">Faible</span></td>
      <td>Avatar modifiable avec une adresse libre ; téléphone modifiable vers un numéro déjà utilisé ; compteur de vues gonflable (15 appels = 15 vues) ; prénom non échappé dans l'email de réinitialisation ; aucun en-tête de sécurité HTTP.</td>
      <td>Avatar uniquement par envoi de fichier ; unicité du téléphone contrôlée ; une vue par visiteur et par heure ; prénom échappé ; en-têtes ajoutés sur l'API et le site (<code>X-Frame-Options</code>, <code>nosniff</code>, <code>Referrer-Policy</code>, CSP de l'API…).</td></tr>
  </table>

  <h3>Fichiers créés ou modifiés pour la sécurité</h3>
  <ul>
    <li><code>backend/app/Providers/AppServiceProvider.php</code> — limiteurs de débit (connexion, mot de passe, inscription, messages)</li>
    <li><code>backend/app/Http/Middleware/SecurityHeaders.php</code> — en-têtes de sécurité de l'API</li>
    <li><code>backend/app/Http/Controllers/Api/*</code> — colonnes publiques limitées, pièces jointes, prix final, avatar, mot de passe oublié</li>
    <li><code>backend/config/sanctum.php</code> — expiration des jetons (30 jours)</li>
    <li><code>backend/.env.example</code> — valeurs par défaut sûres pour la production</li>
    <li><code>frontend/src/utils/safeUrl.js</code>, <code>vite.config.js</code> — liens sûrs, en-têtes du site</li>
    <li><code>frontend/deploy/nginx-security.conf</code> — en-têtes et politique CSP stricte prêts pour la production</li>
  </ul>
</div>

{{-- ================= À FAIRE ================= --}}
<div class="page pb">
  <h2>3. Ce que vous devez faire vous-même</h2>
  <p class="lead">Ces points ne se règlent pas dans le code : ils dépendent de votre serveur, de vos comptes et de décisions à prendre. Cochez au fur et à mesure.</p>

  <h3><span class="tag t-p1">Priorité 1</span>&nbsp; Avant toute mise en ligne</h3>
  <table>
    <tr><th class="ck"></th><th style="width:30%">Action</th><th>Comment faire</th></tr>

    <tr><td class="ck">☐</td><td><b>1. Mettre le dépôt git à l'abri</b><br><span class="muted">Risque : fuite de vos clés</span></td>
      <td>Votre dépôt git est à la racine de votre dossier personnel (<code>/home/aizen</code>) et se trouve à côté de <code>.ssh</code>, <code>.git-credentials</code> et de l'historique du terminal. Un <code>git add .</code> suivi d'un <code>git push</code> les publierait. Créez un dépôt <b>dans le dossier du projet</b> :
<pre>cd ~/.gemini/antigravity/scratch/desby
git init
printf "vendor/\nnode_modules/\n.env\nstorage/*.log\nbackend/storage/mysql_db/\ndist/\n" > .gitignore
git status      # vérifiez qu'aucun .env ni fichier secret n'apparaît
git add . &amp;&amp; git commit -m "Version initiale"</pre>
      Ne lancez plus jamais <code>git add .</code> depuis <code>/home/aizen</code>. Si vous avez déjà publié ce dépôt quelque part, <b>changez</b> vos clés SSH, vos jetons GitHub et le mot de passe stocké dans <code>.git-credentials</code>.</td></tr>

    <tr><td class="ck">☐</td><td><b>2. Désactiver le mode debug</b><br><span class="muted">Risque : traces techniques publiques</span></td>
      <td>Dans le <code>.env</code> du serveur : <code>APP_ENV=production</code> et <code>APP_DEBUG=false</code>. Générez une clé propre à la production : <code>php artisan key:generate</code>. Puis <code>php artisan config:cache</code>.</td></tr>

    <tr><td class="ck">☐</td><td><b>3. Définir le secret du webhook de paiement</b><br><span class="muted">Risque : faux abonnements</span></td>
      <td>Choisissez un secret long et aléatoire (<code>openssl rand -hex 32</code>), placez-le dans <code>GENIUS_PAY_WEBHOOK_SECRET</code> et configurez le <b>même secret</b> dans le tableau de bord Genius Pay. Vérifiez dans leur documentation le nom de l'en-tête de signature (le code lit <code>X-Signature</code> ou <code>X-Webhook-Signature</code>, en HMAC-SHA256 du corps). Faites un paiement de test réel avant d'ouvrir au public.</td></tr>

    <tr><td class="ck">☐</td><td><b>4. Passer en HTTPS</b><br><span class="muted">Risque : mots de passe lisibles</span></td>
      <td>Obtenez un certificat gratuit (Let's Encrypt / Certbot) pour le site <b>et</b> pour l'API. Incluez le fichier <code>frontend/deploy/nginx-security.conf</code> dans la configuration Nginx du site (remplacez <code>api.exemple.ci</code> par l'adresse réelle de l'API). Redirigez tout le trafic HTTP vers HTTPS.</td></tr>

    <tr><td class="ck">☐</td><td><b>5. Changer les mots de passe de démonstration</b><br><span class="muted">Risque : accès administrateur public</span></td>
      <td>Le compte <code>admin@desby.ci</code> a le mot de passe <code>password123</code> (comme les comptes <code>client@desby.ci</code>, <code>artisan@desby.ci</code> et les autres comptes de test). Créez votre vrai compte administrateur (menu Utilisateurs → Créer un compte), connectez-vous avec, puis <b>supprimez ou suspendez tous les comptes de démonstration</b>. Ne lancez jamais le seeder en production.</td></tr>

    <tr><td class="ck">☐</td><td><b>6. Utilisateur MySQL dédié</b><br><span class="muted">Risque : base ouverte</span></td>
      <td>En local, MySQL utilise <code>root</code> sans mot de passe. En production, créez un utilisateur limité à la base <code>desby</code> avec un mot de passe long, et vérifiez que MySQL n'écoute que sur <code>127.0.0.1</code> (jamais sur Internet).
<pre>CREATE USER 'desby'@'localhost' IDENTIFIED BY 'un-mot-de-passe-long-et-unique';
GRANT ALL PRIVILEGES ON desby.* TO 'desby'@'localhost';</pre></td></tr>

    <tr><td class="ck">☐</td><td><b>7. Adresses autorisées (CORS) et tâches planifiées</b></td>
      <td>Dans <code>backend/config/cors.php</code>, remplacez les adresses <code>localhost</code> par le domaine réel du site. Ajoutez la tâche cron qui gère l'expiration des abonnements, les rappels et la purge des sessions :
<pre>* * * * * cd /chemin/vers/backend &amp;&amp; php artisan schedule:run >> /dev/null 2>&amp;1</pre>
      Lancez aussi <code>php artisan migrate --force</code> et <code>php artisan storage:link</code>.</td></tr>
  </table>

  <h3 style="margin-top:22px"><span class="tag t-p2">Priorité 2</span>&nbsp; Dans les semaines qui suivent le lancement</h3>
  <table>
    <tr><th class="ck"></th><th style="width:30%">Action</th><th>Pourquoi et comment</th></tr>
    <tr><td class="ck">☐</td><td><b>Vérifier les inscriptions</b></td><td>Aujourd'hui, n'importe qui crée un compte avec un faux email ou un faux numéro. La limite de 10 inscriptions par heure et par adresse freine l'abus sans l'empêcher. Décision à prendre : confirmation par email (lien) et/ou par code SMS (nécessite un fournisseur SMS).</td></tr>
    <tr><td class="ck">☐</td><td><b>Sauvegardes automatiques</b></td><td>Programmez un <code>mysqldump</code> quotidien conservé hors du serveur, et <b>testez une restauration</b> au moins une fois. La suppression d'un compte par l'administrateur est définitive : la sauvegarde est le seul filet.</td></tr>
    <tr><td class="ck">☐</td><td><b>Surveillance des erreurs</b></td><td>Installez un outil de suivi (par exemple Sentry) et surveillez <code>storage/logs/laravel.log</code>. Vérifiez régulièrement le journal d'audit de l'espace administrateur.</td></tr>
    <tr><td class="ck">☐</td><td><b>Pare-feu du serveur</b></td><td>N'ouvrez que les ports 80 et 443 (et SSH limité à votre adresse). Ex. : <code>ufw allow 80,443/tcp</code>. Désactivez la connexion SSH par mot de passe au profit des clés.</td></tr>
    <tr><td class="ck">☐</td><td><b>Protéger le compte administrateur</b></td><td>Mot de passe long et unique, dans un gestionnaire de mots de passe. Envisagez à terme une double authentification (2FA) et une restriction d'accès à <code>/admin</code> par adresse IP.</td></tr>
    <tr><td class="ck">☐</td><td><b>Conformité légale</b></td><td>L'application collecte des données personnelles (noms, téléphones, adresses, messages). Prévoyez une <b>politique de confidentialité</b>, des <b>conditions générales d'utilisation</b> et des mentions légales, conformément à la loi ivoirienne n° 2013-450 sur la protection des données à caractère personnel (déclaration auprès de l'ARTCI). À faire valider par un juriste.</td></tr>
    <tr><td class="ck">☐</td><td><b>Mettre à jour les 11 vulnérabilités JavaScript restantes</b></td><td>Elles concernent surtout les outils de compilation (Vite, esbuild, Tailwind) qui <b>ne sont pas envoyés aux navigateurs</b>, et se corrigent par des montées de version majeures (<code>npm audit fix --force</code>, à tester). À planifier, pas urgent. Relancez <code>npm audit</code> et <code>composer audit</code> chaque mois.</td></tr>
  </table>

  <h3><span class="tag t-p3">Priorité 3</span>&nbsp; Amélioration continue</h3>
  <table>
    <tr><th class="ck"></th><th style="width:30%">Action</th><th>Pourquoi et comment</th></tr>
    <tr><td class="ck">☐</td><td><b>Session en cookie « httpOnly »</b></td><td>Le jeton de connexion est stocké dans le navigateur (<code>localStorage</code>), ce qui le rend lisible si une faille XSS apparaissait un jour. Aucune XSS n'a été trouvée et la politique CSP prévue la bloquerait, mais un cookie <code>httpOnly</code> (mode SPA de Laravel Sanctum) serait plus robuste.</td></tr>
    <tr><td class="ck">☐</td><td><b>Tests automatisés</b></td><td>Intégrez dans votre suite de tests (PHPUnit / Pest) les contrôles d'accès de ce rapport, pour qu'une future modification ne rouvre pas une faille.</td></tr>
    <tr><td class="ck">☐</td><td><b>Analyse de code complémentaire</b></td><td>Un outil comme SonarQube peut compléter cet audit sur la qualité et les « points sensibles » du code. Il ne détecte pas les failles qui n'apparaissent qu'à l'exécution (fuites de données, énumération de comptes).</td></tr>
    <tr><td class="ck">☐</td><td><b>Nouvel audit</b></td><td>À refaire après chaque grosse évolution (nouveau paiement, application mobile) et avant l'ouverture au grand public, idéalement par un professionnel indépendant.</td></tr>
  </table>

  <div class="box"><b>Vérification rapide après mise en ligne :</b> ouvrez <code>https://votre-api/api/artisans</code> — vous ne devez voir <b>aucun email ni téléphone</b> ; ouvrez une page qui n'existe pas — vous ne devez voir <b>aucune trace technique</b> ; essayez 6 fois un mauvais mot de passe — la 6<sup>e</sup> tentative doit être bloquée.</div>
</div>

{{-- ================= ANNEXES ================= --}}
<div class="page pb" style="padding-top:34px">
  <h2>4. Annexes</h2>

  <h3>A. Détail des campagnes de tests</h3>
  <table>
    <tr><th>Campagne</th><th style="width:12%">Contrôles</th><th>Résultat final</th></tr>
    <tr><td>Accès sans jeton (20 routes)</td><td>20</td><td><span class="tag t-ok">Conforme</span></td></tr>
    <tr><td>Frontières de rôles (client / artisan / admin)</td><td>26</td><td><span class="tag t-ok">Conforme</span></td></tr>
    <tr><td>Accès aux données d'autrui (IDOR)</td><td>14</td><td><span class="tag t-ok">Conforme</span></td></tr>
    <tr><td>Élévation de privilèges / mass assignment</td><td>12</td><td><span class="tag t-ok">Conforme</span></td></tr>
    <tr><td>Fuites de données personnelles (public, réservations, conversations, favoris)</td><td>8</td><td><span class="tag t-ok">Corrigé</span></td></tr>
    <tr><td>Lien piégé / avatar / téléphone</td><td>5</td><td><span class="tag t-ok">Corrigé</span></td></tr>
    <tr><td>Envoi de fichiers malveillants (avatar et messagerie)</td><td>9</td><td><span class="tag t-ok">Conforme</span></td></tr>
    <tr><td>Injections (112 requêtes piégées sur 8 paramètres de recherche)</td><td>4</td><td><span class="tag t-ok">Conforme</span></td></tr>
    <tr><td>Force brute, énumération, limitation de débit</td><td>7</td><td><span class="tag t-ok">Corrigé</span></td></tr>
    <tr><td>Jetons (déconnexion, expiration, nombre de sessions)</td><td>5</td><td><span class="tag t-ok">Corrigé</span></td></tr>
    <tr><td>Webhook de paiement (sans secret, avec secret)</td><td>5</td><td><span class="tag t-ok">Corrigé (secret à définir)</span></td></tr>
    <tr><td>Prix final, compteur de vues</td><td>3</td><td><span class="tag t-ok">Corrigé</span></td></tr>
    <tr><td>En-têtes de sécurité HTTP, fichiers sensibles exposés, traces d'erreur</td><td>18</td><td><span class="tag t-ok">Corrigé / conforme</span></td></tr>
    <tr><td>Audit des dépendances (<code>composer audit</code>, <code>npm audit</code>)</td><td>2</td><td><span class="tag t-mid">PHP : 0 avis — JS : 11 restants (outils)</span></td></tr>
  </table>

  <h3>B. Comptes de démonstration à supprimer avant la production <span class="muted" style="font-weight:normal">(mot de passe : <code>password123</code>)</span></h3>
  <table>
    <tr><th>Compte</th><th>Rôle</th><th>Action</th></tr>
    <tr><td><code>admin@desby.ci</code></td><td>Administrateur</td><td>Remplacer par votre vrai compte, puis supprimer</td></tr>
    <tr><td><code>client@desby.ci</code>, <code>jean.kouassi@desby.ci</code>, <code>mariam.d@desby.ci</code>, <code>koffi.n@desby.ci</code></td><td>Clients</td><td>Supprimer</td></tr>
    <tr><td><code>artisan@desby.ci</code>, <code>issa.s@desby.ci</code>, <code>michel.k@desby.ci</code>, <code>awa.c@desby.ci</code></td><td>Artisans</td><td>Supprimer</td></tr>
  </table>

  <h3>C. Limites de cet audit</h3>
  <ul>
    <li>Audit réalisé <b>sur l'environnement de développement local</b> : le serveur de production (système, Nginx, pare-feu, certificats) n'a pas pu être examiné. Les nombres de contrôles sont indicatifs (plusieurs vérifications ont été rejouées après correction).</li>
    <li>L'intégration réelle avec <b>Genius Pay</b> n'a pas été testée avec de vrais paiements : la logique de signature est vérifiée, pas leur format exact de webhook.</li>
    <li>Audit assisté par IA : <b>ce n'est pas une certification</b> ni un test d'intrusion réalisé par un professionnel. Il réduit fortement le risque sans le supprimer. Non couverts : tests de charge, déni de service, ingénierie sociale, application mobile (inexistante), outils tiers comme SonarQube.</li>
  </ul>
</div>

<div class="foot">Desby — Rapport d'audit de sécurité · 21 octobre 2026 · Confidentiel : à ne pas diffuser publiquement (il décrit des points sensibles de votre infrastructure)</div>
</body>
</html>
