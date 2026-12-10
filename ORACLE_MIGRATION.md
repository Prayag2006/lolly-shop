# Lolly Shop — Vercel se Oracle Cloud Migration Plan

> Website: **www.bestlollyshop.co.nz** (bare domain `bestlollyshop.co.nz` abhi `www` par redirect hota hai, wahi behaviour rakhenge)
> Target: **Oracle Cloud "Always Free" VM, Sydney region** (Australia East). Oracle ka NZ mein koi region nahi hai, Sydney sabse paas hai.
> Downtime: DNS switch ke waqt **1–2 minute** ka chhota gap ho sakta hai (SSL certificate bante waqt). Baaki poore time Vercel live rahega.

**DigitalOcean plan se sabse bada fark:** Oracle par aapko ek khaali Linux server milta hai, platform nahi. Node, web server, SSL, firewall sab server par set karna hota hai. Ye kaam `deploy/oracle/setup.sh` script ek command mein kar deta hai. Lekin GitHub par push karne se site apne aap deploy **nahi** hogi; har update ke liye server par ek command chalani hogi (Phase 7).

---

## Abhi ka setup aur migration mein kya hoga

| Cheez | Abhi | Oracle par |
|---|---|---|
| Frontend (Vite + React) | Vercel | Wahi VM, **Caddy** web server `dist/` serve karega |
| Backend API (Express) | Vercel serverless function | Wahi VM, **systemd service** (`lolly-shop`), hamesha chalta rahega |
| HTTPS certificate | Vercel | Caddy apne aap Let's Encrypt se banata aur renew karta hai |
| Database | MongoDB Atlas | **Wahi rahega** |
| Images | Cloudinary | **Wahi rahega** |
| Login | Firebase Auth | **Wahi rahega**, staging domain authorize karna hoga |
| Payments | Stripe Checkout (webhook nahi hai) | **Wahi rahega** |
| Email | Gmail SMTP, port 587 | **Chalna chahiye**: Oracle sirf port 25 block karta hai, 587 khula hai. Phir bhi Phase 5 mein test karein |
| AI chat | Gemini API | Wahi rahega |
| Domain DNS | Crazy Domains, Vercel par point | A records VM ke IP par (Phase 6) |

Shipping ke liye NZ Post ke env vars hain, lekin code unhe use nahi karta. Shipping flat rate hai ($0 Hamilton / $19 North Island / $39 South Island), isliye NZ Post mein test karne ko kuch nahi hai.

---

## Kharcha

| Item | Approx / month |
|---|---|
| VM: Ampere A1, 2 OCPU + 12 GB RAM (Always Free) | $0 |
| **Total** | **$0**, jab tak Always Free limits ke andar hain |

- Signup par card verify hota hai (chhota temporary hold lagta hai, charge nahi).
- Oracle ne August 2026 mein free A1 limit 4 OCPU / 24 GB se ghata kar 2 OCPU / 12 GB ki thi. Signup se pehle Oracle ka "Always Free Resources" page ek baar dekh lein. Is app ke liye 2 OCPU / 12 GB bahut zyada hai.
- ⚠️ **Idle reclaim:** Oracle Always Free instance ko wapas le sakta hai agar 7 din tak CPU, network aur memory teeno 20% se kam rahein. Chhoti shop ka server aksar itna idle rehta hai. Aam taur par account ko **Pay As You Go** mein upgrade karne se ye nahi hota aur Always Free limits ke andar bill $0 hi rehta hai. Upgrade se pehle Oracle ke docs mein ye confirm kar lein.

---

## Zaroori: security pehle

Project analysis mein jo critical security issues mile the (bina verify ke Google login, 100% coupon codes, bina login ke khule endpoints) wo hosting badalne se theek nahi hote. Go-live (Phase 6) se pehle inhe fix karna behtar hai.

---

## Phase 0 — Oracle account (Day 0)

- [ ] Oracle Cloud account banayein. **Home Region = Australia East (Sydney)** chunein. Ye baad mein **badla nahi ja sakta**, aur Always Free resources sirf home region mein milte hain.
- [ ] Vercel dashboard se saare env vars ki values ek safe jagah (password manager) note kar lein. Chat ya git mein **kabhi na daalein**.
- [ ] Crazy Domains par login check kar lein, aur **abhi ke DNS records ka screenshot** le lein (rollback ke liye).

---

## Phase 1 — Code changes (ho chuke hain, branch `chore/oracle-deploy`)

| Change | File | Kyun |
|---|---|---|
| Server production mein bhi start hota hai | `server/server.js` (end of file) | Pehle `NODE_ENV=production` par `app.listen` chalta hi nahi tha. Ab sirf Vercel/Netlify par skip hota hai |
| `EPHEMERAL_FS=true` flag | `server/server.js`, `server/db.js` | VM par bhi MongoDB hi asli store rahe: DB disconnect ho toh writes 503 dete hain (JSON file mein chupke se save nahi hote), aur fallback cache `/tmp` mein rehta hai, repo ke andar nahi |
| `HOST` env var | `server/server.js` | API port sirf `127.0.0.1` par khulta hai, bahar se seedha nahi |
| Deleted order wapas nahi aata | `server/server.js` (`DELETE /api/orders/:id`) | Hamesha chalne wale server par delete kiya hua order admin list mein wapas dikh jaata |
| `npm start` script | `package.json` | `node server/server.js` |
| Setup / update scripts, service file | `deploy/oracle/` | Server setup ek command mein |
| LF line endings | `.gitattributes` | Windows line endings se Linux par scripts toot jaati hain |

Local test ho chuka hai: VM mode mein server start hota hai, health OK deta hai, DB down hone par writes refuse karta hai; Vercel mode pehle jaisa hi hai. **`setup.sh` asli Oracle VM par abhi tak nahi chali hai**, pehli baar Phase 3 mein chalegi. Koi step fail ho toh script wahin ruk jaati hai aur dobara chalana safe hai.

- [ ] Branch ko commit karke `main` mein merge aur push karein. Vercel par sab pehle jaisa chalega.

---

## Phase 2 — VM banana (Day 1)

1. Oracle Console → **Compute → Instances → Create instance**.
2. **Image:** Canonical Ubuntu 24.04.
3. **Shape:** Ampere → `VM.Standard.A1.Flex` → **2 OCPU, 12 GB**.
   - "Out of capacity" aaye toh thodi der baad dobara try karein (Pay As You Go accounts ko capacity aasani se milti hai). Aakhri option: `VM.Standard.E2.1.Micro` (1 GB RAM). Script us par apne aap swap bana deti hai, lekin build dheere chalega.
4. **Networking:** naya VCN + public subnet, **public IPv4 address assign** ON.
5. **SSH keys:** "Generate a key pair" → **private key download** karke safe rakhein. Ye dobara nahi milti aur kisi ko share nahi karni.
6. Create karein aur instance ka **Public IP** note kar lein.
7. **Security List** (Oracle ka bahar wala firewall): Networking → Virtual Cloud Networks → aapka VCN → Security Lists → Default Security List → **Add Ingress Rules**:
   - Source `0.0.0.0/0`, TCP, Destination port `80`
   - Source `0.0.0.0/0`, TCP, Destination port `443`

   (Server ke andar wala firewall script khud kholti hai. Dono khulne zaroori hain.)

---

## Phase 3 — Server setup (Day 1)

**1. Windows PowerShell se connect karein:**

```powershell
ssh -i "C:\path\to\ssh-key.key" ubuntu@<PUBLIC_IP>
```

Agar "UNPROTECTED PRIVATE KEY FILE" error aaye toh pehle ye chalayein:

```powershell
icacls "C:\path\to\ssh-key.key" /inheritance:r /grant:r "$($env:USERNAME):(R)"
```

**2. Server par code laayein** (`/home` ke andar nahi, `/opt` mein):

```bash
sudo mkdir -p /opt/lolly-shop
sudo chown ubuntu:ubuntu /opt/lolly-shop
git clone https://github.com/Prayag2006/lolly-shop.git /opt/lolly-shop
```

Agar repo **private** hai toh pehle deploy key banayein:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/lolly_deploy -N ""
cat ~/.ssh/lolly_deploy.pub
```

Ye public key GitHub → repo → Settings → **Deploy keys** mein add karein (read-only), phir:

```bash
GIT_SSH_COMMAND='ssh -i ~/.ssh/lolly_deploy' git clone git@github.com:Prayag2006/lolly-shop.git /opt/lolly-shop
git -C /opt/lolly-shop config core.sshCommand 'ssh -i ~/.ssh/lolly_deploy'
```

**3. `.env` file banayein:**

```bash
nano /opt/lolly-shop/.env
```

Vercel wali values paste karein:

`MONGODB_URI`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `GEMINI_API_KEY`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, aur `SITE_URL=https://www.bestlollyshop.co.nz`

- `JWT_SECRET` **bilkul wahi** rakhein jo Vercel par hai, warna switch ke waqt sab log logout ho jaayenge.
- `NODE_ENV`, `PORT`, `HOST`, `EPHEMERAL_FS` daalne ki zaroorat nahi, service file inhe set karti hai.
- `VERCEL_OIDC_TOKEN` aur `BLOB_READ_WRITE_TOKEN` **nahi** chahiye.

**4. Setup script chalayein** (staging address ke saath):

`sslip.io` ek free DNS service hai: `203-0-113-10.sslip.io` apne aap IP `203.0.113.10` par point karta hai. Isse domain switch se pehle hi HTTPS ke saath test ho jaata hai. Apne IP ke dots ko dash se badal kar likhein:

```bash
sudo bash /opt/lolly-shop/deploy/oracle/setup.sh 203-0-113-10.sslip.io
```

Script ye sab karti hai: Node.js 24 aur Caddy install, firewall mein port 80/443, alag service user, dependencies + frontend build, Caddy config, API service start, aur aakhir mein health check dikhati hai.

---

## Phase 4 — Bahar ki services update karna

- [ ] **MongoDB Atlas → Network Access:** agar `0.0.0.0/0` allowed hai toh abhi kuch nahi karna. Warna VM ka Public IP add karein.
- [ ] **Firebase Console → Authentication → Settings → Authorized domains:** `203-0-113-10.sslip.io` (apna wala) add karein.
- [ ] **Stripe:** koi change nahi.

---

## Phase 5 — Staging par poora test (Day 1–2)

`https://203-0-113-10.sslip.io` (apna wala) par check karein:

- [ ] `/api/health` → `"database":"connected"`, `"serverless":false`, `"ephemeralFs":true`
- [ ] Home, Shop, product detail page (page refresh karke bhi)
- [ ] Mobile search, category filters
- [ ] Login / signup (Firebase)
- [ ] Admin: product add/edit, image upload (Cloudinary), stock update
- [ ] Cart → checkout → **Stripe test mode** payment → success page → order admin mein dikhe
- [ ] **Order email aur contact form email** aate hain (Gmail SMTP port 587)
- [ ] Admin mein ek test order delete karein, wo wapas nahi aana chahiye
- [ ] Chatbot, coupon, newsletter signup, testimonials
- [ ] **Reboot test:** `sudo reboot`, 1–2 minute baad site apne aap wapas aani chahiye

Kuch bhi fail ho toh **ruk jaayein**. Vercel abhi bhi live hai, customers par koi asar nahi.

Logs dekhne ke liye:

```bash
sudo journalctl -u lolly-shop -n 100 --no-pager
```

```bash
sudo journalctl -u caddy -n 100 --no-pager
```

---

## Phase 6 — Domain switch (Day 2–3)

NZ ke raat ke time karein, jab traffic sabse kam ho.

1. **24 ghante pehle:** Crazy Domains mein records ka TTL 300 sec kar dein.
2. **Server par** asli domains add karein (staging address bhi rakhein):

   ```bash
   sudo bash /opt/lolly-shop/deploy/oracle/setup.sh www.bestlollyshop.co.nz 203-0-113-10.sslip.io --redirect bestlollyshop.co.nz
   ```

   Caddy certificate ki koshish karta rahega; DNS badalne ke baad hi banega.
3. **Crazy Domains:** `@` (root) ka **A record** → VM ka Public IP. `www` ka record bhi **A record** → VM ka Public IP (purana Vercel CNAME hata kar).
4. Check karein ki DNS badal gaya:

   ```bash
   nslookup www.bestlollyshop.co.nz 8.8.8.8
   ```

   Naya IP dikhe toh server par:

   ```bash
   sudo systemctl restart caddy
   ```

   ~1 minute mein certificate ban jaata hai. Is beech jin visitors ka DNS badal chuka hai unhe certificate error dikh sakta hai; yahi 1–2 minute ka gap hai.
5. Firebase authorized domains mein `bestlollyshop.co.nz` aur `www.bestlollyshop.co.nz` confirm karein.
6. Live site par Phase 5 ki checklist dobara chalayein. Ek **real chhota order** karke dekh lein.

---

## Phase 7 — Roz ka kaam, monitoring, Vercel band karna

**Naya code deploy karna** (ab GitHub push se apne aap nahi hota):

```bash
bash /opt/lolly-shop/deploy/oracle/update.sh
```

Isme ~1 minute lagta hai aur site us dauraan thodi der unavailable ho sakti hai, isliye kam traffic ke time chalayein.

- [ ] 1 hafte tak logs aur site par nazar rakhein. Memory/CPU: `htop` ya Oracle Console → Instance → Metrics.
- [ ] Ubuntu security updates apne aap lagte hain. Login par "System restart required" dikhe toh kam traffic ke time `sudo reboot` kar dein.
- [ ] Idle reclaim wala risk yaad rakhein (upar "Kharcha" section).
- [ ] Sab theek chale toh **Atlas Network Access** mein `0.0.0.0/0` hata kar sirf VM ka IP rakhein (Vercel band karne ke baad). Ye pehle se zyada safe hai.
- [ ] Vercel project pause/delete karne se pehle confirm karein ki DB mein koi `blob.vercel-storage.com` image URL nahi bacha.
- [ ] Code cleanup (optional): `vercel.json`, `api/`, `netlify/`, `netlify.toml`, `serverless-http`, `@vercel/blob`.

VM par koi data nahi rehta (data Atlas mein, images Cloudinary mein). VM kabhi kho jaaye toh naya VM banakar Phase 2–3 dobara chalane se site wapas aa jaati hai, isliye `.env` ki values hamesha password manager mein rakhein.

---

## Rollback plan

- Domain switch se **pehle**: kuch nahi karna, Vercel live hai.
- Domain switch ke **baad**: Crazy Domains mein DNS records wapas Phase 0 ke screenshot jaise kar dein (Vercel wale). TTL kam hai, isliye ~5–30 minute mein wapas ho jaata hai.
- Database dono jagah ek hi (Atlas) hai, isliye data sync ya data loss ka issue nahi hoga.

---

## Timeline summary

| Din | Kaam |
|---|---|
| Day 0 | Oracle account (Sydney), env values note, DNS screenshot, branch merge |
| Day 1 | VM + Security List (Phase 2), server setup (Phase 3), services (Phase 4) |
| Day 1–2 | Staging testing (Phase 5) |
| Day 2–3 | TTL kam → domains add → DNS switch → live test (Phase 6) |
| Day 3–10 | Monitoring, phir Vercel band (Phase 7) |
