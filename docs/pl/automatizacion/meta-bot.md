# Meta Bot

![Meta Bot](https://criptomachine.com/docs/gitbook/meta-bot.png)


**Meta Bot** — autonomiczny operator licencjonowany przez MCM Ultima.

**Meta Bot** automatyzuje codzienne zadania farmy w zamian za prowizję.

{% hint style="success" %}
**Darmowa aktywacja:** zakup za **0 MCM**, licencja permanentna. Najlepszy dla farm z 5+ aktywnymi ASIC.
{% endhint %}

## Aktywacja

| Pojęcie | Wartość |
|---------|---------|
| Koszt zakupu | **0 MCM** (darmowa aktywacja) |
| Licencja | Permanentna (`META_BOT_PERMANENT_EXPIRY`) |
| Przełącznik | Włącz/wyłącz na Farmie |

Callables: `purchaseMetaBot`, `setMetaBotEnabled`, `syncMetaBot`

## Prowizja dzienna

```
fee = 5% × total_daily_production_active_machines
```

Stała: `META_BOT_DAILY_FEE_RATE = 0.05`

Pobierana z salda po wykonaniu cyklu.

## Kolejność operacji (co 24 h)

1. **Wznowienie** maszyn zamrożonych przez katastrofę (`disasterPaused`)  
2. **Naprawa** sprzętu w konserwacji  
3. **Opłata energii** (najpierw kupony, potem MCM)  
4. **Odbiór** skumulowanych nagród  
5. **Pobranie** prowizji serwisu  

## Harmonogram serwera

`processMetaBot` — funkcja zaplanowana **co godzinę**; wykonuje maks. **1 cykl/24 h** na użytkownika.

## Kiedy ma sens

| Sytuacja | Rekomendacja |
|----------|--------------|
| Mała farma (1–4 ASIC) | Ręcznie zwykle wystarczy |
| Średnia-duża farma | Bot unika utraty cykli |
| Aktywny blizzard | Bot wznawia po opłaceniu energii |
| Niska płynność MCM | Wyłącz bota (prowizja 5%) |

## Ograniczenia

- Nie kupuje maszyn ani nie ewoluuje sam  
- Nie obsługuje marketplace  
- Wymaga salda/kuponów na energię i naprawy  
- Jeśli opłata energii się nie powiedzie, maszyny pozostają offline do interwencji  

---

Dalej: [Sponsorzy i partnerzy protokołu MCM](../ecosistema/patrocinadores-y-alianzas.md)
