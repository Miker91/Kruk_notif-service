# Notification Service

Mikroserwis odpowiedzialny za wysylanie powiadomien w systemie windykacyjnym.

## Funkcjonalnosci

- Wysylka email/SMS do dluznikow
- Powiadomienia wewnetrzne dla zespolu
- Logowanie wszystkich zdarzen systemowych

## Obslugiwane eventy

| Event | Akcja |
|-------|-------|
| `payment.created` | Email: potwierdzenie zlozenia platnosci |
| `payment.completed` | Email: platnosc zaksiegowana |
| `payment.failed` | Email: problem z platnoscia + alert wewnetrzny |
| `document.generated` | Email: nowy dokument dostepny |

## Konfiguracja

**Queue:** `notif-service.all`
**Bindings:** `payment.#`, `document.#`

## Uruchomienie

```bash
npm install
npm run dev
```

## Zmienne srodowiskowe

| Zmienna | Domyslna | Opis |
|---------|----------|------|
| PORT | 3003 | Port HTTP |
| RABBITMQ_URL | amqp://localhost:5672 | URL RabbitMQ |
| SMTP_HOST | - | Host serwera SMTP |
| SMTP_USER | - | Uzytkownik SMTP |
| SMTP_PASS | - | Haslo SMTP |
