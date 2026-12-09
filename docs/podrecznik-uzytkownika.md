# Podręcznik użytkownika

Platforma szkoleń wdrożeniowych służy do samodzielnego przechodzenia szkoleń przez nowych pracowników
(organizacja pracy, BHP, RODO) i do kontroli wyników przez dział kadr.

W systemie są dwie role:

| Rola | Kto | Co może |
|---|---|---|
| **Kursant** | nowy pracownik | przegląda przypisane kursy, czyta materiał, rozwiązuje testy, pobiera zaświadczenia, widzi swoją historię wyników |
| **Administrator** | pracownik działu kadr | zarządza kursami, modułami, pytaniami i kontami, przypisuje kursy, przegląda raporty i wyniki wszystkich osób |

Interfejs działa w przeglądarce na komputerze i na telefonie. Na małym ekranie menu boczne otwiera się przyciskiem
w lewym górnym rogu.

**Spis treści**

- [1. Logowanie i hasło](#1-logowanie-i-hasło)
- [2. Kursant](#2-kursant)
  - [2.1. Moje kursy](#21-moje-kursy)
  - [2.2. Kurs i moduły](#22-kurs-i-moduły)
  - [2.3. Test końcowy](#23-test-końcowy)
  - [2.4. Wynik i zaświadczenie](#24-wynik-i-zaświadczenie)
  - [2.5. Historia wyników](#25-historia-wyników)
- [3. Administrator](#3-administrator)
  - [3.1. Kursy](#31-kursy)
  - [3.2. Moduły z materiałem](#32-moduły-z-materiałem)
  - [3.3. Pytania testowe](#33-pytania-testowe)
  - [3.4. Ustawienia i publikacja kursu](#34-ustawienia-i-publikacja-kursu)
  - [3.5. Użytkownicy i przypisywanie kursów](#35-użytkownicy-i-przypisywanie-kursów)
  - [3.6. Raporty](#36-raporty)
- [4. Najczęstsze pytania](#4-najczęstsze-pytania)

---

## 1. Logowanie i hasło

![Ekran logowania](img/k01-logowanie.png)

Zaloguj się adresem e-mail i hasłem otrzymanym od działu kadr. Po pierwszym logowaniu (oraz po resecie hasła przez
administratora) system **wymaga ustawienia własnego hasła** – dopóki tego nie zrobisz, pozostałe funkcje są
niedostępne.

Hasło musi mieć co najmniej 8 znaków, w tym literę i cyfrę. Hasło można zmienić w dowolnej chwili:
menu użytkownika w lewym dolnym rogu → **Zmień hasło**. Tam też jest **Wyloguj się**.

![Zmiana hasła](img/k11-zmiana-hasla.png)

Sesja wygasa po 8 godzinach bezczynności – wtedy system poprosi o ponowne zalogowanie.

---

## 2. Kursant

### 2.1. Moje kursy

![Moje kursy](img/k02-moje-kursy.png)

Strona startowa kursanta. Każda karta to kurs przypisany przez dział kadr:

- **status** – Nierozpoczęty, W trakcie, Czeka na test, Test niezaliczony albo Zaliczony,
- **liczba modułów, pytań i limit czasu** testu,
- **pasek postępu** – moduły z materiałem i test końcowy jako ostatni krok (100% oznacza zaliczony test),
- **przycisk** prowadzący do kursu (Rozpocznij kurs / Kontynuuj / Przejdź do testu / Podejdź ponownie / Zobacz kurs).

Na telefonie karty układają się jedna pod drugą:

<img src="img/k12-mobile-moje-kursy.png" alt="Moje kursy na telefonie" width="300">

### 2.2. Kurs i moduły

![Strona kursu](img/k03-kurs.png)

Strona kursu pokazuje listę modułów i kartę testu końcowego. Moduły przechodzi się **po kolei** – kolejny
odblokowuje się po przeczytaniu poprzedniego (ikona kłódki oznacza moduł zablokowany). Przycisk **Zacznij** /
**Dalej** prowadzi do pierwszego nieprzeczytanego modułu.

![Moduł z materiałem](img/k04-modul.png)

Moduł zawiera materiał szkoleniowy (tekst, obrazy, tabele) i ewentualnie pliki PDF do pobrania. Na górze widać,
który to moduł i pasek postępu w kursie. Po przeczytaniu kliknij **Przeczytane – dalej** (w ostatnim module:
**Zakończ materiał**). Do przeczytanych modułów można wracać w dowolnym momencie.

### 2.3. Test końcowy

![Test odblokowany](img/k05-test-odblokowany.png)

Po przeczytaniu wszystkich modułów karta testu pokazuje przycisk **Rozpocznij test**.

![Rozwiązywanie testu](img/k06-test.png)

- Pytania **jednokrotnego wyboru** (kółko) mają jedną poprawną odpowiedź.
- Pytania **wielokrotnego wyboru** (kwadrat) mogą mieć kilka poprawnych odpowiedzi. Pytanie jest zaliczone
  **tylko wtedy, gdy zaznaczysz wszystkie poprawne odpowiedzi i żadnej błędnej** – nie ma punktów częściowych.
- Kolejność pytań i odpowiedzi jest losowana przy każdym podejściu.
- U góry widać licznik odpowiedzi (np. 2/10) oraz **pozostały czas**. 5 minut i 1 minutę przed końcem pojawi się
  ostrzeżenie, a po upływie czasu test **zostanie wysłany automatycznie** z zaznaczonymi odpowiedziami.
- Odpowiedzi zapisują się na bieżąco – po odświeżeniu strony lub powrocie do testu (**Wróć do testu** na stronie
  kursu) nic nie ginie. Czas biegnie jednak dalej.

![Potwierdzenie wysłania](img/k07-test-potwierdzenie.png)

Kliknij **Wyślij test** i potwierdź. Jeżeli na któreś pytania nie odpowiedziano, system o tym ostrzeże –
pytania bez odpowiedzi liczą się jako błędne.

### 2.4. Wynik i zaświadczenie

![Wynik – test zaliczony](img/k08-wynik-zaliczony.png)

Wynik pojawia się od razu po wysłaniu: procent poprawnych odpowiedzi liczony od **wszystkich pytań testu**,
liczba poprawnych odpowiedzi i lista pytań z oznaczeniem poprawnie/błędnie. Test jest zaliczony przy wyniku
**co najmniej 80%** (kurs może wymagać więcej, ale nigdy mniej).

Po zaliczeniu kliknij **Pobierz zaświadczenie (PDF)**. Zaświadczenie zawiera imię i nazwisko, nazwę kursu,
datę zaliczenia, wynik i numer zaświadczenia:

![Zaświadczenie PDF](img/k13-zaswiadczenie.png)

![Wynik – test niezaliczony](img/k09-wynik-niezaliczony.png)

Przy wyniku poniżej progu zaświadczenie **nie jest dostępne**. Przejrzyj materiał i kliknij **Podejdź ponownie** –
liczba podejść nie jest ograniczona. Po zaliczeniu kursu kolejne podejścia nie są już potrzebne.

### 2.5. Historia wyników

![Historia wyników](img/k10-historia.png)

Menu **Historia wyników** pokazuje wszystkie podejścia do testów: datę, kurs, wynik, liczbę poprawnych
odpowiedzi i status. Przy zaliczonych podejściach jest przycisk **Zaświadczenie**. Kliknięcie daty otwiera
szczegóły wyniku. Podejście oznaczone „wysłany po upływie czasu” zostało zamknięte automatycznie.

---

## 3. Administrator

Menu administratora: **Kursy**, **Użytkownicy**, **Raporty**.

### 3.1. Kursy

![Lista kursów](img/a01-kursy.png)

Lista wszystkich kursów ze statusem (**Opublikowany** – widoczny dla kursantów, **Szkic** – w przygotowaniu),
liczbą modułów, pytań i przypisanych osób. Wyszukiwarka nad listą przeszukuje nazwy i opisy kursów, a filtr pozwala
pokazać tylko opublikowane kursy albo szkice. Kliknięcie karty otwiera edytor kursu.

![Nowy kurs](img/a02-nowy-kurs.png)

**Nowy kurs** tworzy kurs jako szkic. Podaj nazwę, opis, próg zaliczenia (od 80 do 100%, domyślnie 80%), opcjonalny limit czasu
na test oraz czy pytania i odpowiedzi mają być losowane.

### 3.2. Moduły z materiałem

![Moduły kursu](img/a03-kurs-moduly.png)

Zakładka **Moduły** pokazuje moduły w kolejności, w jakiej przechodzi je kursant. Strzałki zmieniają kolejność,
ołówek otwiera edytor, kosz usuwa moduł (razem z załącznikami i postępem kursantów w tym module).
**Dodaj moduł** pyta o tytuł i od razu otwiera edytor.

![Edytor modułu](img/a04-edytor-modulu.png)

Treść modułu zapisuje się w formacie **Markdown**, ale znaczników nie trzeba znać – **pasek przycisków** nad polem
wstawia je za Ciebie: nagłówek sekcji, pogrubienie, kursywę, listę punktowaną i numerowaną, odnośnik i tabelę.
Przycisk działa na zaznaczonym tekście (np. pogrubia zaznaczone słowa) albo wstawia przykład w miejscu kursora –
wystarczy go nadpisać.

Pod polem znajduje się rozwijana **ściąga składni** – tabela „co wpisać → jak to wygląda” dla wszystkich
obsługiwanych elementów:

![Ściąga składni Markdown](img/a04b-sciaga-markdown.png)

Zakładka **Podgląd** pokazuje treść tak, jak zobaczy ją kursant:

![Podgląd modułu](img/a05-edytor-modulu-podglad.png)

Panel **Załączniki** przyjmuje obrazy (PNG, JPG, GIF, WebP) i pliki PDF do 10 MB. Przycisk obok pliku
**wstawia go do treści** w miejscu kursora (obraz wyświetli się w materiale, PDF jako odnośnik do pobrania).
Pamiętaj o **Zapisz moduł** – przy próbie wyjścia z niezapisanymi zmianami system o tym przypomni.

### 3.3. Pytania testowe

![Pytania kursu](img/a06-kurs-pytania.png)

Zakładka **Pytania** pokazuje wszystkie pytania testu z zaznaczonymi poprawnymi odpowiedziami (zielony
znacznik). Test końcowy obejmuje wszystkie pytania kursu.

![Edycja pytania](img/a07-pytanie-edycja.png)

W oknie pytania wybierasz typ:

- **Jednokrotny wybór** – zaznacz dokładnie jedną poprawną odpowiedź (kółko),
- **Wielokrotny wybór** – zaznacz wszystkie poprawne odpowiedzi (kwadraty).

Pytanie musi mieć od 2 do 10 odpowiedzi, **co najmniej jedną poprawną**, a odpowiedzi nie mogą się powtarzać –
formularz nie pozwoli zapisać pytania, które łamie te zasady.

Jeżeli kursanci rozwiązywali już test, zmiana lub usunięcie pytania **nie zmienia zapisanych wyników** –
system zachowuje poprzednią wersję pytania w archiwum, a w teście pojawia się nowa.

### 3.4. Ustawienia i publikacja kursu

![Ustawienia kursu](img/a08-kurs-ustawienia.png)

Zakładka **Ustawienia** pozwala zmienić nazwę, opis, próg zaliczenia (nie niższy niż 80% – zgodnie z zasadą, że
zaświadczenie przysługuje od 80%), limit czasu i losowanie. Zmiany progu
i limitu czasu dotyczą nowych podejść – rozpoczęte i zakończone podejścia zachowują warunki z chwili startu.

Przycisk **Opublikuj** w nagłówku udostępnia kurs przypisanym kursantom. Kurs musi mieć co najmniej jeden moduł
i jedno pytanie. **Cofnij publikację** ukrywa kurs przed kursantami bez usuwania danych.

Kurs, do którego ktoś już podchodził, **nie może zostać usunięty** – historia podejść jest dowodem przeszkolenia.
Można jedynie cofnąć jego publikację.

### 3.5. Użytkownicy i przypisywanie kursów

![Użytkownicy](img/a09-uzytkownicy.png)

Lista kont z wyszukiwarką (imię, nazwisko lub e-mail) i filtrem roli. Lista jest podzielona na strony po 20 osób –
przyciski **Poprzednia** / **Następna** pod tabelą. Wyszukiwanie, filtr i numer strony są zapisywane w adresie, więc
po odświeżeniu strony lub powrocie z innej zakładki widok się nie zmienia. Status „Hasło tymczasowe” oznacza osobę,
która jeszcze nie ustawiła własnego hasła.

![Nowy użytkownik](img/a10-nowy-uzytkownik.png)

**Dodaj użytkownika** – podaj imię, nazwisko, e-mail i rolę. Hasło tymczasowe jest generowane automatycznie
(przycisk z różdżką losuje nowe). Dla kursanta od razu **wybierz kursy do przypisania**: wpisz fragment nazwy kursu
w polu „Przypisane kursy” i wybierz go z podpowiedzi – wybrane kursy pojawiają się jako znaczniki (× usuwa kurs
z wyboru). Po zapisaniu hasło tymczasowe pojawi się w powiadomieniu – przekaż je pracownikowi.

![Menu akcji](img/a11-menu-akcji.png)

Menu **⋯** przy użytkowniku:

- **Edytuj** – dane, rola, aktywność konta. Nieaktywny użytkownik nie może się zalogować (jest wylogowywany
  natychmiast). Nie można dezaktywować własnego konta ani odebrać sobie roli administratora.
- **Przypisz kursy** – przypisane kursy jako znaczniki; kolejne dodaje się przez wyszukanie nazwy, a × odpina kurs
  (tylko kursanci). Odpięcie kursu nie usuwa historii wyników.

  ![Przypisywanie kursów](img/a12-przypisz-kursy.png)

- **Historia wyników** – wszystkie podejścia pracownika z datą, wynikiem i zaświadczeniami.

  ![Historia wyników pracownika](img/a13-historia-pracownika.png)

- **Resetuj hasło** – nadaje nowe hasło tymczasowe; pracownik zmieni je przy logowaniu.

### 3.6. Raporty

![Raporty](img/a14-raporty.png)

Podsumowanie wszystkich kursów: liczba przypisań, zaliczonych i oczekujących szkoleń, a dla każdego kursu
rozkład statusów kursantów, **zdawalność** (odsetek przypisanych osób, które zaliczyły test) i **średni wynik**
wszystkich podejść. Wyszukiwarka nad tabelą zawęża listę kursów. **Eksport CSV** zapisuje zestawienie do pliku
otwieranego w Excelu.

![Raport kursu](img/a15-raport-kursu.png)

Kliknięcie nazwy kursu otwiera raport szczegółowy: status każdej przypisanej osoby, postęp, najlepszy wynik,
liczba podejść, data zaliczenia oraz zaświadczenie. Jeżeli ktoś rozpoczął test i go nie wysłał, pod statusem widać
„test rozpoczęty” z datą. Kafelki w karcie „Status kursantów” pokazują liczbę i udział osób w każdym statusie –
**kliknięcie kafelka** (np. „Nie rozpoczęło”) pokazuje w tabeli tylko te osoby, a ponowne kliknięcie zdejmuje filtr.
Osoby **wypisane z kursu**, które zdążyły do niego podejść, pozostają w tabeli z oznaczeniem „Wypisany(-a) z kursu” –
ich podejścia wliczają się do liczby podejść i średniego wyniku, ale nie do kafelków statusów ani zdawalności
(te dotyczą osób, które mają kurs do zrobienia). Nad tabelą można też **wyszukać osobę** po imieniu, nazwisku lub e-mailu oraz **filtrować po
statusie** (np. tylko osoby, które jeszcze nie zaliczyły kursu). Lista jest podzielona na strony po 20 osób, a liczniki
i średnie w kafelkach zawsze dotyczą wszystkich przypisanych osób. **Eksport CSV** zawiera pełną listę.

---

## 4. Najczęstsze pytania

**Nie widzę kursu, który powinienem mieć.**
Kurs musi być przypisany do Twojego konta i opublikowany. Skontaktuj się z działem kadr.

**Moduł jest zablokowany.**
Moduły przechodzi się po kolei – przeczytaj wcześniejsze moduły kursu.

**Zamknąłem przeglądarkę w trakcie testu.**
Odpowiedzi są zapisane. Wróć do kursu i kliknij **Wróć do testu**. Jeżeli w międzyczasie minął limit czasu,
test został zamknięty z zapisanymi odpowiedziami, a wynik jest w historii.

**Dlaczego przy pytaniu wielokrotnego wyboru nie dostałem punktu, choć zaznaczyłem poprawną odpowiedź?**
Pytanie jest zaliczone tylko przy zaznaczeniu **kompletu** poprawnych odpowiedzi i żadnej błędnej.

**Nie mogę pobrać zaświadczenia.**
Zaświadczenie jest dostępne wyłącznie po zaliczeniu testu (wynik co najmniej równy progowi kursu).

**Zapomniałem hasła.**
Poproś administratora o reset hasła – otrzymasz nowe hasło tymczasowe.
