# RestoLayout & Live Floor Management System 🍽️📍

SaaS platforma za vizuelno upravljanje tlocrtom restorana, stolovima u realnom vremenu, višekorisničkim layout profilima i kriptografski zaštićenim QR rezervacijama.

---

## 🚀 Ključni Moduli

1. **Uređivač Tlocrta (Floor Builder za Vlasnike)** ✏️
   - **Crtanje od nule:** Opcija "Prazan Objekat" omogućava vlasniku da očisti tlocrt i iscrta sve samostalno.
   - **Dodavanje stolova:** Izbor oblika (Kvadratni 2 os., Pravougaoni 4 os., Veliki 6 os., Okrugli 4 os., VIP Okrugli 8 os., Separe/Booth) i postavljanje jednim klikom na mapu.
   - **Drag & Drop pomjeranje:** Slobodno prevlačenje stolova mišem uz automatsko snap-to-grid poravnanje (20px).
   - **Rotacija i kapacitet:** Rotacija stola (-45°, +45°, +90°) i podešavanje broja mjesta u realnom vremenu.
   - **Brisanje stolova:** Brisanje klikom na ikonicu kante.
   - **Crtanje zidova:** Alat za spajanje tačaka u zidove i pregrade.
   - **Dodavanje arhitektonskih elemenata:** Šank/Bar, POS Kasa, Toaleti M/Ž.
   - **Automatsko čuvanje:** Sve promjene vlasnika se perzistiraju u `localStorage` (ili PostgreSQL bazi).

2. **Live Floor Management & Real-Time Sinkronizacija (Konobari)** 👁️
   - Statusi stolova: `FREE` (zeleno), `RESERVED` (žuto), `OCCUPIED` (crveno), `BILL_PENDING` (cijan), `PAID` (ljubičasto).
   - Dvosmjerna sinhronizacija preko WebSockets / Supabase Realtime protokola (PostgreSQL CDC).
   - Optimistička ažuriranja na klijentu (<1ms) sa automatskim rollbackom u slučaju mrežne greške.

3. **Security-First QR Kod Modul & PWA Gostinjsko Iskustvo** 📱
   - **Zero-Trust & Anti-IDOR:** Nema predvidljivih ID-jeva (`/table/3`).
   - HMAC-SHA256 kriptografski potpisani tokeni sa `crypto.timingSafeEqual` zaštitom od timing napada.
   - Mobilni PWA simulator za goste (`/table/[token]`): uvid u status stola, poziv konobara, zahtjev za račun i digitalni meni unutar mock pametnog telefona.

---

## 🛠️ Lokalno Pokretanje

Server se pokreće komandom:

```powershell
npm.cmd run dev
```

Aplikaciju otvorite u pretraživaču na adresi: **[http://localhost:5173/](http://localhost:5173/)**

Pokretanje ugrađenih verifikacionih testova:
```powershell
node test-runner.ts
```