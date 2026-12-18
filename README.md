# Türkiye'yi Uçur 🇹🇷

Flappy Bird tarzında, Türkiye temalı ve seçilebilir siyasetçi karakterli arcade uçuş oyunu.

## Özellikler

- **Gerçek Kafa Fotoğraflı Karakterler (Şimdilik 2 Karakter):**
  - **RTE** (Recep Tayyip Erdoğan) — gerçek dekupe portre kafası + **İHA kanatları**.
  - **Bahçeli** (Devlet Bahçeli) — gerçek dekupe portre kafası + gümüş kanatlar.
  - Her karakter kartına tıkladığınızda farklı replikler/ses tonlarıyla ses verir; isterseniz **📷 Foto** ile kendi fotoğrafınızı, **🎙️ Ses** ile birden fazla `.mp3`/`.wav`/`.ogg` ses kaydınızı yükleyebilirsiniz.
- **Doğal Ses Tasarımı & Her Boru Geçişinde Sesli Vecize:**
  - Yapay bip/efekt sesleri yerine arkada çok kısık sesle varsayılan olarak **Mehter – Ceddin Deden** (`assets/audio/bg_mehter.mp3`, Kamu Malı) çalar; isterseniz menüden **Melodik** (*TimTaj – Ramadan Feast*), **Türkü** (*Oleg Silukov – Turkish Folk Music*) veya **📂 MP3** ile kendi dosyanızı seçebilirsiniz.
  - Her borudan geçtiğinizde seçili karakterin 12 farklı vecizesinden biri hem alt bantta görünür hem de doğal Türkçe ses kaydıyla (`assets/audio/voices/`) okunur; vecize okunurken arka plan müziği otomatik olarak yumuşakça kısılır.
  - İsterseniz kartlardaki **🎙️ Ses** butonuyla kendi `.mp3`/`.wav`/`.ogg` kayıtlarınızı da ekleyebilirsiniz.
- **Resmi Parti Amblemli Üst Borular & Ülke Bayraklı Alt Borular:**
  - **Üst borular:** Resmi **CHP**, **HDP** ve **İYİ PARTİ** logoları.
  - **Alt borular:** **ABD**, **ALMANYA** ve **FRANSA** bayrakları.
- **Toplanabilir Bonuslar:**
  - 🍵 **Çay** (`+2 Puan`) · 🚗 **TOGG** (`+3 Puan`) · 🌉 **Köprü** (`+3 Puan`) · 🛣️ **Otoyol** (`+2 Puan`)
- **Türkiye Siluetli Dinamik Arka Plan:**
  - Boğaz Köprüsü, Galata Kulesi, Atakule, Kız Kulesi ve Boğaz vapurlarıyla her 10 puanda bir **☀️ Sabah → 🌇 Gün Batımı → 🌙 Gece** geçişi.
- **Oyun Bitti & Rekorlar:**
  - Yenilince **"BİR TAKIM DIŞ GÜÇLER KAZANDI!"** ekranı, toplanan bonus özeti, madalyalar ve karakter bazlı rekor takibi.

## Nasıl Çalıştırılır?

```bash
python3 -m http.server 8765
```
Ardından tarayıcıda `http://127.0.0.1:8765` adresine gidin (veya doğrudan `index.html` dosyasını açın).
