-- =====================================================================================
-- Platforma szkoleń wdrożeniowych – dane testowe
--
-- Zawartość: 4 konta, 3 kursy (9 modułów), 30 pytań jednokrotnego i wielokrotnego wyboru,
-- przypisania, postęp oraz przykładowa historia podejść (do pokazania raportów i zaświadczeń).
--
-- Uruchomienie: na pustej bazie, PO skrypcie schema.sql (patrz db/README.md).
-- Aplikacja w środowisku Development wczytuje ten plik automatycznie (Database:SeedDemoData).
--
-- Konta (hasła wyłącznie demonstracyjne – zmień je lub usuń konta przed wdrożeniem):
--   admin@firma.pl              Admin123!     administrator (dział kadr)
--   jan.kowalski@firma.pl       Kursant123!   kursant – zaliczony kurs, inne w trakcie
--   anna.nowak@firma.pl         Kursant123!   kursant – niezaliczony test
--   piotr.wisniewski@firma.pl   Kursant123!   kursant – nowy pracownik, nic nie rozpoczął
--
-- Treść pytań jest przykładowa – zleceniodawca dostarczy docelową. Aby ją podmienić,
-- wystarczy edytować sekcje „Pytania” poniżej (zasady: ≥ 2 odpowiedzi, ≥ 1 poprawna,
-- przy SingleChoice dokładnie jedna poprawna).
-- =====================================================================================

BEGIN;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM courses) OR EXISTS (SELECT 1 FROM users) THEN
        RAISE EXCEPTION 'Baza zawiera już dane – skrypt seed.sql jest przeznaczony dla pustej bazy.';
    END IF;
END $$;

-- -------------------------------------------------------------------------------------
-- Użytkownicy (hasła: skróty PBKDF2 w formacie ASP.NET Core Identity v3)
-- -------------------------------------------------------------------------------------
INSERT INTO users (id, email, password_hash, first_name, last_name, role, is_active, must_change_password, created_at) VALUES
(1, 'admin@firma.pl',            'AQAAAAIAAYagAAAAEG1sTf8bgOryYbtvu2JcnH0lnPKbWj/9Yini8OX+BO6TAACutHgKb2ZUPKc8dtQK9g==', 'Katarzyna', 'Zielińska',  'Admin',   true, false, now() - interval '30 days'),
(2, 'jan.kowalski@firma.pl',     'AQAAAAIAAYagAAAAECL474I7VD5bythj1jnw97/TU7wOejInZD4XDlyD/j4/IRyj9NdQillws+acbYCY3g==', 'Jan',       'Kowalski',   'Learner', true, false, now() - interval '14 days'),
(3, 'anna.nowak@firma.pl',       'AQAAAAIAAYagAAAAEHjt9QYMBJ8gSzgGa6Htfmc8nGyBSozUpKAJrTbOI/6e6xtbaEanhu6MoHolBQ1nTw==', 'Anna',      'Nowak',      'Learner', true, false, now() - interval '10 days'),
(4, 'piotr.wisniewski@firma.pl', 'AQAAAAIAAYagAAAAEDnzXT65p7xDD1U/hwn6nm1TgCadZocO025QBWfOtvGwam0fO9PN6pRzEuRPtNtPsg==', 'Piotr',     'Wiśniewski', 'Learner', true, false, now() - interval '1 day');

-- -------------------------------------------------------------------------------------
-- Kursy
-- -------------------------------------------------------------------------------------
INSERT INTO courses (id, title, description, pass_threshold_percent, time_limit_minutes, shuffle_questions, shuffle_answers, is_published, created_at) VALUES
(1, 'Podstawy organizacji pracy',
    'Jak działa firma: struktura, czas pracy, nieobecności i narzędzia, z których korzystamy na co dzień.',
    80, 15, true, true, true, now() - interval '30 days'),
(2, 'Zasady bezpiecznej pracy (BHP)',
    'Obowiązkowe szkolenie wstępne BHP: obowiązki pracownika, ochrona przeciwpożarowa i pierwsza pomoc.',
    80, 20, true, true, true, now() - interval '30 days'),
(3, 'Ochrona danych osobowych (RODO)',
    'Czym są dane osobowe, jak je bezpiecznie przetwarzać i co robić w razie naruszenia.',
    80, 20, true, true, true, now() - interval '30 days');

-- -------------------------------------------------------------------------------------
-- Moduły z materiałem (Markdown)
-- -------------------------------------------------------------------------------------
INSERT INTO modules (id, course_id, "order", title, content_markdown) VALUES
(1, 1, 1, 'Witamy w firmie', $md$
## Struktura organizacyjna

Firma składa się z działów, z których każdy ma **kierownika** odpowiedzialnego za organizację pracy zespołu:

| Dział | Czym się zajmuje |
|---|---|
| Kadry i płace | umowy, urlopy, wynagrodzenia, szkolenia |
| Administracja | biuro, sprzęt, dostęp do budynku |
| IT | konta, komputery, pomoc techniczna |
| Sprzedaż i obsługa klienta | kontakt z klientami |

## Twój pierwszy tydzień

1. Odbierz identyfikator i sprzęt w administracji.
2. Przejdź szkolenia wdrożeniowe na tej platformie – **wszystkie są obowiązkowe**.
3. Umów się z przełożonym na rozmowę o celach na okres próbny.

> W razie wątpliwości pierwszą osobą kontaktową jest Twój **bezpośredni przełożony**.
$md$),
(2, 1, 2, 'Czas pracy i nieobecności', $md$
## Czas pracy

- Norma czasu pracy to **8 godzin na dobę** i przeciętnie **40 godzin w tygodniu**.
- Pracujesz w godzinach ustalonych z przełożonym; elastyczny start pracy jest możliwy między 7:00 a 9:00.
- Nadgodziny wymagają **wcześniejszej zgody przełożonego**.

## Urlop wypoczynkowy

- Wymiar urlopu wynosi **20 dni** (staż pracy krótszy niż 10 lat) lub **26 dni** (co najmniej 10 lat).
- Do stażu wlicza się m.in. okres nauki w szkole średniej lub wyższej.
- Wniosek urlopowy składasz w systemie kadrowym z wyprzedzeniem, a urlop akceptuje przełożony.

## Choroba i inne nieobecności

- O nieobecności zawiadom przełożonego **niezwłocznie**, najpóźniej w drugim dniu nieobecności.
- Zwolnienie lekarskie (e-ZLA) lekarz wystawia elektronicznie – pracodawca otrzymuje je automatycznie.
$md$),
(3, 1, 3, 'Narzędzia i komunikacja', $md$
## Z czego korzystamy

- **Poczta i kalendarz** – spotkania planujemy w kalendarzu, z agendą w opisie.
- **Komunikator firmowy** – szybkie pytania i rozmowy zespołowe.
- **System kadrowy** – wnioski urlopowe, dane osobowe, paski płacowe.
- **Zgłoszenia do IT** – każdą awarię lub potrzebę dostępu zgłaszasz przez system zgłoszeń, nie mailem.

## Zasady komunikacji

- Odpowiadamy na wiadomości w ciągu jednego dnia roboczego.
- Informacji poufnych **nie wysyłamy** na prywatne skrzynki ani komunikatory.
- Na spotkania przychodzimy punktualnie, a nieobecność zgłaszamy organizatorowi.
$md$),
(4, 2, 1, 'Podstawowe obowiązki BHP', $md$
## Szkolenia BHP

Każdy nowy pracownik przechodzi **szkolenie wstępne**, które składa się z:

- **instruktażu ogólnego** – zasady BHP obowiązujące w całej firmie,
- **instruktażu stanowiskowego** – zagrożenia na konkretnym stanowisku pracy.

Bez szkolenia wstępnego **nie wolno dopuścić** pracownika do pracy.

## Obowiązki pracownika

- przestrzegać przepisów i zasad BHP oraz poleceń przełożonych,
- utrzymywać porządek na stanowisku pracy,
- używać środków ochrony indywidualnej zgodnie z przeznaczeniem,
- poddawać się wymaganym badaniom lekarskim,
- niezwłocznie zawiadomić przełożonego o zauważonym wypadku lub zagrożeniu.

## Praca przy komputerze

Przy pracy przy monitorze ekranowym przysługuje co najmniej **5 minut przerwy po każdej godzinie** pracy.
$md$),
(5, 2, 2, 'Ochrona przeciwpożarowa i ewakuacja', $md$
## Gdy zauważysz pożar

1. **Zaalarmuj** osoby w pobliżu i zadzwoń pod numer alarmowy **112**.
2. Jeżeli to bezpieczne, spróbuj ugasić pożar w zarodku podręcznym sprzętem gaśniczym.
3. Gdy ogień się rozprzestrzenia – **ewakuuj się** najbliższym wyjściem ewakuacyjnym.

## Zasady ewakuacji

- Kieruj się znakami ewakuacyjnymi (zielone tablice).
- **Nie korzystaj z wind.**
- Udaj się na wyznaczone **miejsce zbiórki** i poczekaj na sprawdzenie obecności.
- Nie wracaj do budynku bez zgody kierującego akcją.

## Gaśnice

Gaśnica proszkowa **ABC** nadaje się do gaszenia ciał stałych, cieczy i gazów palnych. Urządzeń elektrycznych pod napięciem **nie gasimy wodą**.
$md$),
(6, 2, 3, 'Pierwsza pomoc i wypadki przy pracy', $md$
## Pierwsza pomoc

1. Oceń, czy miejsce zdarzenia jest **bezpieczne** dla Ciebie.
2. Sprawdź przytomność i oddech poszkodowanego.
3. Wezwij pomoc – numer **112** (lub 999 – pogotowie ratunkowe).
4. Jeżeli poszkodowany nie oddycha – rozpocznij resuscytację (30 uciśnięć : 2 oddechy).

Apteczki i defibrylator AED są oznaczone zielonym znakiem z białym krzyżem.

## Wypadek przy pracy

- Każdy wypadek **niezwłocznie** zgłoś przełożonemu.
- Okoliczności i przyczyny wypadku ustala **zespół powypadkowy**.
- Nie zmieniaj miejsca zdarzenia, chyba że wymaga tego ratowanie ludzi lub zapobieżenie dalszym zagrożeniom.
$md$),
(7, 3, 1, 'Czym są dane osobowe', $md$
## Definicja

**Dane osobowe** to wszelkie informacje o zidentyfikowanej lub możliwej do zidentyfikowania osobie fizycznej – np. imię i nazwisko, adres e-mail, numer PESEL, numer telefonu, wizerunek czy adres IP.

## Szczególne kategorie danych

Wymagają wyjątkowej ochrony. Należą do nich dane ujawniające:

- pochodzenie rasowe lub etniczne,
- poglądy polityczne, przekonania religijne lub światopoglądowe,
- przynależność do związków zawodowych,
- dane genetyczne i biometryczne,
- dane dotyczące **zdrowia**, seksualności lub orientacji seksualnej.

## Kto jest kim

- **Administrator danych** – decyduje o celach i sposobach przetwarzania (w przypadku danych pracowników jest nim pracodawca).
- **Podmiot przetwarzający** – przetwarza dane w imieniu administratora (np. firma księgowa).
- **Inspektor ochrony danych (IOD)** – doradza i nadzoruje przestrzeganie RODO.
$md$),
(8, 3, 2, 'Zasady przetwarzania danych', $md$
## Zasady z art. 5 RODO

- **zgodność z prawem, rzetelność i przejrzystość**,
- **ograniczenie celu** – dane zbieramy w konkretnym celu,
- **minimalizacja danych** – tylko tyle, ile potrzeba,
- **prawidłowość** – dane muszą być aktualne,
- **ograniczenie przechowywania** – nie dłużej, niż to konieczne,
- **integralność i poufność** – odpowiednie zabezpieczenia,
- **rozliczalność** – administrator musi umieć wykazać przestrzeganie zasad.

## Prawa osób, których dane dotyczą

Prawo dostępu do danych, sprostowania, usunięcia („prawo do bycia zapomnianym”), ograniczenia przetwarzania, przenoszenia danych oraz sprzeciwu.

## Na co dzień

- Blokuj komputer, odchodząc od biurka (**Windows + L**).
- Nie zostawiaj dokumentów z danymi na biurku ani w drukarce.
- Dokumenty z danymi niszcz w niszczarce, a nie w zwykłym koszu.
$md$),
(9, 3, 3, 'Incydenty i bezpieczeństwo informacji', $md$
## Naruszenie ochrony danych

Naruszeniem jest np. zgubienie laptopa lub pendrive'a, wysłanie wiadomości z danymi do niewłaściwego adresata albo nieuprawniony dostęp do systemu.

**Każde podejrzenie naruszenia zgłoś natychmiast** inspektorowi ochrony danych lub przełożonemu.

Administrator ma **72 godziny** na zgłoszenie naruszenia do **Prezesa Urzędu Ochrony Danych Osobowych (PUODO)**, jeśli powoduje ono ryzyko dla osób, których dane dotyczą.

## Phishing

- Sprawdzaj adres nadawcy i linki, zanim w nie klikniesz.
- Firma **nigdy** nie prosi mailem o podanie hasła.
- Podejrzane wiadomości zgłaszaj do działu IT.

## Kary

Za naruszenie RODO grożą administracyjne kary pieniężne do **20 mln euro** lub **4% rocznego światowego obrotu** przedsiębiorstwa.
$md$);

-- Treść modułów zapisana w blokach $md$ zaczyna się i kończy znakiem nowej linii – usuwamy je.
UPDATE modules SET content_markdown = btrim(content_markdown, E'\n');

-- -------------------------------------------------------------------------------------
-- Pytania – kurs 1: Podstawy organizacji pracy
-- -------------------------------------------------------------------------------------
INSERT INTO questions (id, course_id, "order", text, type, is_archived) VALUES
(1,  1, 1,  'Kto jest Twoją pierwszą osobą kontaktową w razie wątpliwości dotyczących pracy?', 'SingleChoice', false),
(2,  1, 2,  'Jaka jest dobowa norma czasu pracy?', 'SingleChoice', false),
(3,  1, 3,  'Ile dni urlopu wypoczynkowego przysługuje pracownikowi ze stażem pracy krótszym niż 10 lat?', 'SingleChoice', false),
(4,  1, 4,  'Kiedy najpóźniej należy zawiadomić przełożonego o nieobecności w pracy?', 'SingleChoice', false),
(5,  1, 5,  'Co jest wymagane, aby pracować w nadgodzinach?', 'SingleChoice', false),
(6,  1, 6,  'Jak zgłaszasz awarię komputera lub potrzebę nadania dostępu?', 'SingleChoice', false),
(7,  1, 7,  'Które sprawy załatwiasz w systemie kadrowym?', 'MultipleChoice', false),
(8,  1, 8,  'Które zasady komunikacji obowiązują w firmie?', 'MultipleChoice', false),
(9,  1, 9,  'Co należy zrobić w pierwszym tygodniu pracy?', 'MultipleChoice', false),
(10, 1, 10, 'Które okresy wlicza się do stażu pracy, od którego zależy wymiar urlopu?', 'MultipleChoice', false);

INSERT INTO answer_options (question_id, "order", text, is_correct) VALUES
(1, 1, 'Bezpośredni przełożony', true),
(1, 2, 'Prezes zarządu', false),
(1, 3, 'Dowolny pracownik działu IT', false),
(2, 1, '6 godzin', false),
(2, 2, '8 godzin', true),
(2, 3, '10 godzin', false),
(2, 4, '12 godzin', false),
(3, 1, '20 dni', true),
(3, 2, '24 dni', false),
(3, 3, '26 dni', false),
(4, 1, 'W pierwszym dniu po powrocie do pracy', false),
(4, 2, 'Najpóźniej w drugim dniu nieobecności', true),
(4, 3, 'W ciągu tygodnia', false),
(5, 1, 'Wcześniejsza zgoda przełożonego', true),
(5, 2, 'Wystarczy wpisać godziny w kalendarzu', false),
(5, 3, 'Zgoda współpracowników z zespołu', false),
(6, 1, 'Mailem do dowolnej osoby z IT', false),
(6, 2, 'Przez system zgłoszeń IT', true),
(6, 3, 'Na komunikatorze w kanale ogólnym', false),
(7, 1, 'Wnioski urlopowe', true),
(7, 2, 'Aktualizacja danych osobowych', true),
(7, 3, 'Paski płacowe', true),
(7, 4, 'Zgłaszanie awarii sprzętu', false),
(8, 1, 'Odpowiadamy na wiadomości w ciągu jednego dnia roboczego', true),
(8, 2, 'Poufne informacje można przesłać na prywatną skrzynkę, jeśli jest pilnie', false),
(8, 3, 'Nieobecność na spotkaniu zgłaszamy organizatorowi', true),
(8, 4, 'Spotkania planujemy w kalendarzu z agendą', true),
(9, 1, 'Odebrać identyfikator i sprzęt w administracji', true),
(9, 2, 'Przejść szkolenia wdrożeniowe na platformie', true),
(9, 3, 'Złożyć wniosek o pierwszy urlop', false),
(9, 4, 'Umówić rozmowę o celach z przełożonym', true),
(10, 1, 'Okres nauki w szkole średniej lub wyższej', true),
(10, 2, 'Okres zatrudnienia u poprzednich pracodawców', true),
(10, 3, 'Czas spędzony na hobby', false);

-- -------------------------------------------------------------------------------------
-- Pytania – kurs 2: Zasady bezpiecznej pracy (BHP)
-- -------------------------------------------------------------------------------------
INSERT INTO questions (id, course_id, "order", text, type, is_archived) VALUES
(11, 2, 1,  'Pod jaki numer dzwonisz, aby wezwać pomoc w razie pożaru lub wypadku?', 'SingleChoice', false),
(12, 2, 2,  'Czego NIE wolno robić podczas ewakuacji budynku?', 'SingleChoice', false),
(13, 2, 3,  'Jaka przerwa przysługuje przy pracy przy monitorze ekranowym?', 'SingleChoice', false),
(14, 2, 4,  'Kto ustala okoliczności i przyczyny wypadku przy pracy?', 'SingleChoice', false),
(15, 2, 5,  'Czym nie wolno gasić urządzeń elektrycznych pod napięciem?', 'SingleChoice', false),
(16, 2, 6,  'Jaki jest stosunek uciśnięć klatki piersiowej do oddechów ratowniczych podczas resuscytacji osoby dorosłej?', 'SingleChoice', false),
(17, 2, 7,  'Z jakich części składa się szkolenie wstępne BHP?', 'MultipleChoice', false),
(18, 2, 8,  'Które z poniższych należą do obowiązków pracownika w zakresie BHP?', 'MultipleChoice', false),
(19, 2, 9,  'Co należy zrobić po zauważeniu pożaru?', 'MultipleChoice', false),
(20, 2, 10, 'Do gaszenia czego nadaje się gaśnica proszkowa ABC?', 'MultipleChoice', false);

INSERT INTO answer_options (question_id, "order", text, is_correct) VALUES
(11, 1, '112', true),
(11, 2, '997', false),
(11, 3, '0800 100 100', false),
(12, 1, 'Korzystać z wind', true),
(12, 2, 'Kierować się znakami ewakuacyjnymi', false),
(12, 3, 'Udać się na miejsce zbiórki', false),
(13, 1, 'Co najmniej 5 minut po każdej godzinie pracy', true),
(13, 2, '15 minut raz na zmianę', false),
(13, 3, 'Przerwa nie przysługuje', false),
(14, 1, 'Zespół powypadkowy', true),
(14, 2, 'Poszkodowany pracownik', false),
(14, 3, 'Dział IT', false),
(14, 4, 'Najbliższy świadek zdarzenia', false),
(15, 1, 'Wodą', true),
(15, 2, 'Gaśnicą proszkową', false),
(15, 3, 'Gaśnicą śniegową (CO₂)', false),
(16, 1, '15 : 2', false),
(16, 2, '30 : 2', true),
(16, 3, '5 : 1', false),
(17, 1, 'Instruktaż ogólny', true),
(17, 2, 'Instruktaż stanowiskowy', true),
(17, 3, 'Egzamin państwowy', false),
(18, 1, 'Utrzymywanie porządku na stanowisku pracy', true),
(18, 2, 'Stosowanie środków ochrony indywidualnej', true),
(18, 3, 'Niezwłoczne zawiadomienie przełożonego o zagrożeniu', true),
(18, 4, 'Samodzielna naprawa instalacji elektrycznej', false),
(19, 1, 'Zaalarmować osoby w pobliżu', true),
(19, 2, 'Zadzwonić pod numer 112', true),
(19, 3, 'Wrócić do biura po rzeczy osobiste', false),
(19, 4, 'Ewakuować się, gdy ogień się rozprzestrzenia', true),
(20, 1, 'Ciał stałych', true),
(20, 2, 'Cieczy palnych', true),
(20, 3, 'Gazów palnych', true),
(20, 4, 'Tylko papieru', false);

-- -------------------------------------------------------------------------------------
-- Pytania – kurs 3: Ochrona danych osobowych (RODO)
-- -------------------------------------------------------------------------------------
INSERT INTO questions (id, course_id, "order", text, type, is_archived) VALUES
(21, 3, 1,  'Kto jest administratorem danych osobowych pracowników?', 'SingleChoice', false),
(22, 3, 2,  'Ile czasu ma administrator na zgłoszenie naruszenia ochrony danych do PUODO?', 'SingleChoice', false),
(23, 3, 3,  'Co robisz, gdy zgubisz służbowego laptopa?', 'SingleChoice', false),
(24, 3, 4,  'Jaka jest maksymalna wysokość kary za naruszenie RODO?', 'SingleChoice', false),
(25, 3, 5,  'Jak należy pozbyć się wydruku zawierającego dane osobowe?', 'SingleChoice', false),
(26, 3, 6,  'Otrzymujesz maila z prośbą o podanie hasła do systemu. Co robisz?', 'SingleChoice', false),
(27, 3, 7,  'Które z poniższych informacji są danymi osobowymi?', 'MultipleChoice', false),
(28, 3, 8,  'Które dane należą do szczególnych kategorii danych osobowych?', 'MultipleChoice', false),
(29, 3, 9,  'Które z poniższych są zasadami przetwarzania danych z art. 5 RODO?', 'MultipleChoice', false),
(30, 3, 10, 'Jakie prawa przysługują osobie, której dane dotyczą?', 'MultipleChoice', false);

INSERT INTO answer_options (question_id, "order", text, is_correct) VALUES
(21, 1, 'Pracodawca', true),
(21, 2, 'Każdy pracownik działu kadr osobno', false),
(21, 3, 'Urząd skarbowy', false),
(22, 1, '24 godziny', false),
(22, 2, '72 godziny', true),
(22, 3, '14 dni', false),
(22, 4, '30 dni', false),
(23, 1, 'Natychmiast zgłaszam to inspektorowi ochrony danych lub przełożonemu', true),
(23, 2, 'Czekam kilka dni, może się znajdzie', false),
(23, 3, 'Zgłaszam dopiero przy rocznym przeglądzie sprzętu', false),
(24, 1, '10 tys. euro', false),
(24, 2, '20 mln euro lub 4% rocznego światowego obrotu', true),
(24, 3, '100 tys. zł', false),
(25, 1, 'Zniszczyć w niszczarce', true),
(25, 2, 'Wyrzucić do kosza na makulaturę', false),
(25, 3, 'Zostawić w drukarce dla odbiorcy', false),
(26, 1, 'Nie podaję hasła i zgłaszam wiadomość do działu IT', true),
(26, 2, 'Podaję hasło, jeśli nadawca podpisał się jako IT', false),
(26, 3, 'Odpisuję z pytaniem, do czego jest potrzebne', false),
(27, 1, 'Imię i nazwisko', true),
(27, 2, 'Służbowy adres e-mail jan.kowalski@firma.pl', true),
(27, 3, 'Numer PESEL', true),
(27, 4, 'Średnia temperatura w Warszawie w lipcu', false),
(28, 1, 'Dane dotyczące zdrowia', true),
(28, 2, 'Przekonania religijne', true),
(28, 3, 'Przynależność do związków zawodowych', true),
(28, 4, 'Adres zamieszkania', false),
(29, 1, 'Minimalizacja danych', true),
(29, 2, 'Ograniczenie celu', true),
(29, 3, 'Rozliczalność', true),
(29, 4, 'Nieograniczony czas przechowywania danych', false),
(30, 1, 'Prawo dostępu do danych', true),
(30, 2, 'Prawo do sprostowania danych', true),
(30, 3, 'Prawo do usunięcia danych', true),
(30, 4, 'Prawo do wglądu w dane innych pracowników', false);

-- -------------------------------------------------------------------------------------
-- Przypisania kursów
-- -------------------------------------------------------------------------------------
INSERT INTO course_assignments (user_id, course_id, assigned_at, assigned_by_id) VALUES
(2, 1, now() - interval '14 days', 1),
(2, 2, now() - interval '14 days', 1),
(2, 3, now() - interval '14 days', 1),
(3, 2, now() - interval '10 days', 1),
(3, 3, now() - interval '10 days', 1),
(4, 1, now() - interval '1 day', 1),
(4, 2, now() - interval '1 day', 1),
(4, 3, now() - interval '1 day', 1);

-- -------------------------------------------------------------------------------------
-- Postęp w modułach
--   Jan:  kurs 1 – całość, kurs 2 – 2 z 3 modułów
--   Anna: kurs 3 – całość
-- -------------------------------------------------------------------------------------
INSERT INTO module_progress (user_id, module_id, completed_at) VALUES
(2, 1, now() - interval '13 days'),
(2, 2, now() - interval '13 days'),
(2, 3, now() - interval '13 days'),
(2, 4, now() - interval '3 days'),
(2, 5, now() - interval '3 days'),
(3, 7, now() - interval '8 days'),
(3, 8, now() - interval '8 days'),
(3, 9, now() - interval '8 days');

-- -------------------------------------------------------------------------------------
-- Historia podejść do testów
--   Jan,  kurs 1: 1. podejście 7/10 (70%, niezaliczone), 2. podejście 9/10 (90%, zaliczone)
--   Anna, kurs 3: 1. podejście 6/10 (60%, niezaliczone)
-- Odpowiedzi są wyliczane z klucza: pytania o numerze ≤ N – zaznaczone poprawne odpowiedzi,
-- pozostałe – pierwsza błędna odpowiedź.
-- -------------------------------------------------------------------------------------
INSERT INTO test_attempts (id, user_id, course_id, started_at, expires_at, submitted_at, pass_threshold_percent,
                           question_order, correct_count, total_count, score_percent, passed, auto_submitted) VALUES
('0193a000-0000-7000-8000-000000000001', 2, 1, now() - interval '12 days 10 minutes', now() - interval '12 days' + interval '5 minutes',
    now() - interval '12 days', 80, ARRAY(SELECT id FROM questions WHERE course_id = 1 ORDER BY "order"), 7, 10, 70.00, false, false),
('0193a000-0000-7000-8000-000000000002', 2, 1, now() - interval '11 days 8 minutes', now() - interval '11 days' + interval '7 minutes',
    now() - interval '11 days', 80, ARRAY(SELECT id FROM questions WHERE course_id = 1 ORDER BY "order"), 9, 10, 90.00, true, false),
('0193a000-0000-7000-8000-000000000003', 3, 3, now() - interval '7 days 12 minutes', now() - interval '7 days' + interval '8 minutes',
    now() - interval '7 days', 80, ARRAY(SELECT id FROM questions WHERE course_id = 3 ORDER BY "order"), 6, 10, 60.00, false, false);

INSERT INTO attempt_answers (attempt_id, question_id, option_order, selected_option_ids, is_correct)
SELECT a.id,
       q.id,
       ARRAY(SELECT o.id FROM answer_options o WHERE o.question_id = q.id ORDER BY o."order"),
       CASE WHEN q."order" <= a.correct_count
            THEN ARRAY(SELECT o.id FROM answer_options o WHERE o.question_id = q.id AND o.is_correct ORDER BY o."order")
            ELSE ARRAY(SELECT o.id FROM answer_options o WHERE o.question_id = q.id AND NOT o.is_correct ORDER BY o."order" LIMIT 1)
       END,
       q."order" <= a.correct_count
FROM test_attempts a
JOIN questions q ON q.course_id = a.course_id AND NOT q.is_archived;

-- -------------------------------------------------------------------------------------
-- Sekwencje identyfikatorów po wstawieniu jawnych wartości
-- -------------------------------------------------------------------------------------
SELECT setval(pg_get_serial_sequence('users', 'id'),     (SELECT max(id) FROM users));
SELECT setval(pg_get_serial_sequence('courses', 'id'),   (SELECT max(id) FROM courses));
SELECT setval(pg_get_serial_sequence('modules', 'id'),   (SELECT max(id) FROM modules));
SELECT setval(pg_get_serial_sequence('questions', 'id'), (SELECT max(id) FROM questions));

COMMIT;
