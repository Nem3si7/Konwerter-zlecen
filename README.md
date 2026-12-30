# Edytor przesyłek WZ

Aplikacja w przeglądarce do wpisywania przesyłek i eksportu tabeli `.xls` do TMS. Strona działa na GitHub Pages, a konta, zlecenia i historia są w bazie Firebase.

## Uruchomienie (ok. 20 minut, raz)

### 1. Projekt Firebase
1. Wejdź na <https://console.firebase.google.com> i kliknij **Utwórz projekt** (np. `edytor-wz`). Google Analytics nie jest potrzebne. Zostań przy darmowym planie **Spark**.

### 2. Logowanie
1. W menu wybierz **Authentication** → **Rozpocznij**.
2. Na karcie **Sign-in method** włącz **E-mail/hasło** (tylko pierwszy przełącznik) i zapisz.

### 3. Baza danych
1. W menu wybierz **Firestore Database** → **Utwórz bazę danych**. Lokalizacja: `europe-central2 (Warsaw)` – później nie da się jej zmienić. Tryb: **produkcyjny**.
2. Otwórz kartę **Reguły**, usuń całą treść, wklej zawartość pliku `firestore.rules` i kliknij **Opublikuj**.

### 4. Połączenie aplikacji z bazą
1. Kliknij koło zębate → **Ustawienia projektu**. W części **Twoje aplikacje** kliknij ikonę `</>`, wpisz nazwę i zarejestruj aplikację (bez Hostingu).
2. Skopiuj wartości `apiKey`, `authDomain`, `projectId` i `appId` do pliku `config.js`.

Te wartości nie są hasłem i mogą być publiczne. Danych pilnują konta i reguły z kroku 3.

### 5. GitHub
1. Załóż **publiczne** repozytorium (strony z prywatnych repozytoriów wymagają płatnego planu). W kodzie nie ma danych firmy ani klientów.
2. Kliknij **Add file → Upload files** i przeciągnij całą zawartość tego folderu, razem z podfolderami. Zatwierdź.
3. **Settings → Pages** → Source: **Deploy from a branch**, Branch: **main**, folder **/ (root)** → **Save**. Po 1–2 minutach pojawi się tam adres strony.

### 6. Pierwsze wejście
1. **Od razu** otwórz stronę i załóż konto administratora. Do tego momentu mógłby to zrobić każdy, kto zna adres; potem już nikt.
2. **Administracja → Przenieś dane…** – wskaż `edytor-wz-dane.json` ze wspólnego dysku. Wcześniej wszyscy powinni zamknąć starą wersję. **Nie wgrywaj tego pliku na GitHub** – repozytorium jest publiczne, a w pliku są adresy i telefony odbiorców.
3. **Administracja → Dodaj użytkownika** – aplikacja poda jednorazowe hasło do przekazania. Przy pierwszym logowaniu każdy ustawia własne.

## Jak to działa
- **Historia.** Każdy zapis zlecenia tworzy niezmienny wpis z pełną treścią, autorem i czasem. Baza odrzuca zmianę bez takiego wpisu, a wpisów nie może zmienić ani skasować nawet administrator.
- **Numery WZ** nadaje baza w chwili eksportu. Do tego czasu numer przy przesyłce jest przewidywany. Każdy klient ma osobny licznik na każdy miesiąc, od 00001; miesiąc i rok pochodzą z daty wystawienia.
- **Usunięte** zlecenia trafiają do Archiwum → Usunięte i można je przywrócić.
- **Nowe hasło** od administratora tworzy nowe konto wewnętrzne pod tym samym loginem, a stare blokuje. W Firebase widać wtedy dwa wpisy – to normalne.

## Limity darmowego planu
1 GB danych, 50 000 odczytów i 20 000 zapisów dziennie. Po przekroczeniu dziennego limitu baza nie przyjmuje zmian do następnego dnia. Zużycie widać w Firestore → **Usage**. Plan Spark nie robi kopii zapasowych.

## Pliki
| Plik | Rola |
| --- | --- |
| `config.js` | dane połączenia z Firebase |
| `firestore.rules` | reguły dostępu – po zmianie trzeba je ponownie opublikować w konsoli |
| `js/app.js` | przesyłki, nadawcy, odbiorcy, rozpoznawanie maili, zapis `.xls` |
| `js/pallets.js` | rysunki nośników i wybór typu |
| `fonts/` | krój pisma Barlow (licencja OFL) |
| `js/cloud.js` | zapis do bazy, scalanie zmian, eksport |
| `js/account.js`, `js/history.js` | konta i przenoszenie danych, historia i archiwum |
| `tests/`, `.github/` | automatyczny test reguł (zakładka **Actions**) |
