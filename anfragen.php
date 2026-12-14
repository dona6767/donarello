<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

date_default_timezone_set('Europe/Zurich');

// Hilfsfunktion: JSON-Antwort senden und Skript beenden
function antwort(int $status, array $daten)
{
    http_response_code($status);
    echo json_encode($daten, JSON_UNESCAPED_UNICODE);
    exit;
}

// Nur POST-Anfragen erlauben
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    antwort(405, ['ok' => false, 'meldung' => 'Nur POST-Anfragen sind erlaubt.']);
}

// Daten einlesen (JSON vom fetch, sonst normales Formular)
$eingabe = json_decode(file_get_contents('php://input'), true);
if (!is_array($eingabe)) {
    $eingabe = $_POST;
}

$werte = [];
foreach (['vorname', 'nachname', 'typ', 'telefon', 'email', 'datum'] as $feld) {
    $wert = $eingabe[$feld] ?? '';
    $werte[$feld] = is_string($wert) ? trim($wert) : '';
}

// ---------- Validierung (serverseitig, darf man dem Browser nie allein glauben) ----------
$erlaubteTypen = [
    'Portrait',
    'Business / Bewerbung',
    'Produkt',
    'Event',
    'Sport',
    'Paar / Familie',
    'Sonstiges',
];

$fehler = [];

if ($werte['vorname'] === '' || mb_strlen($werte['vorname']) > 100) {
    $fehler['vorname'] = 'Bitte gib deinen Vornamen ein.';
}

if ($werte['nachname'] === '' || mb_strlen($werte['nachname']) > 100) {
    $fehler['nachname'] = 'Bitte gib deinen Nachnamen ein.';
}

if (!in_array($werte['typ'], $erlaubteTypen, true)) {
    $fehler['typ'] = 'Bitte wähle eine Art von Shooting.';
}

$ziffern = preg_replace('/\D/', '', $werte['telefon']);
if (
    !preg_match('/^[+\d\s()\/-]+$/', $werte['telefon'])
    || strlen($ziffern) < 7
    || strlen($ziffern) > 15
) {
    $fehler['telefon'] = 'Bitte gib eine gültige Telefonnummer ein.';
}

if (
    !filter_var($werte['email'], FILTER_VALIDATE_EMAIL)
    || strlen($werte['email']) > 254
) {
    $fehler['email'] = 'Bitte gib eine gültige E-Mail ein.';
}

$datum = DateTime::createFromFormat('Y-m-d', $werte['datum']);
if (!$datum || $datum->format('Y-m-d') !== $werte['datum']) {
    $fehler['datum'] = 'Bitte wähle ein gültiges Wunschdatum.';
} elseif ($werte['datum'] < date('Y-m-d')) {
    $fehler['datum'] = 'Das Datum darf nicht in der Vergangenheit liegen.';
}

if ($fehler) {
    antwort(422, [
        'ok' => false,
        'meldung' => implode(' ', $fehler),
        'fehler' => $fehler,
    ]);
}

// ---------- Datenbank ----------
// Die DB liegt im Ordner "data", der per .htaccess für Besucher gesperrt wird
$ordner = __DIR__ . '/data';
if (!is_dir($ordner)) {
    mkdir($ordner, 0755, true);
}
$htaccess = $ordner . '/.htaccess';
if (!file_exists($htaccess)) {
    file_put_contents($htaccess, "Require all denied\n");
}

try {
    $pdo = new PDO('sqlite:' . $ordner . '/donastills.db');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $pdo->exec('
        CREATE TABLE IF NOT EXISTS anfragen (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            vorname     TEXT NOT NULL,
            nachname    TEXT NOT NULL,
            typ         TEXT NOT NULL,
            telefon     TEXT NOT NULL,
            email       TEXT NOT NULL,
            datum       TEXT NOT NULL,
            erstellt_am TEXT NOT NULL DEFAULT (datetime(\'now\', \'localtime\'))
        )
    ');

    // Prepared Statement: schützt vor SQL-Injection
    $stmt = $pdo->prepare('
        INSERT INTO anfragen (vorname, nachname, typ, telefon, email, datum)
        VALUES (:vorname, :nachname, :typ, :telefon, :email, :datum)
    ');
    $stmt->execute([
        ':vorname'  => $werte['vorname'],
        ':nachname' => $werte['nachname'],
        ':typ'      => $werte['typ'],
        ':telefon'  => $werte['telefon'],
        ':email'    => $werte['email'],
        ':datum'    => $werte['datum'],
    ]);

    antwort(201, ['ok' => true]);
} catch (PDOException $e) {
    error_log('anfragen.php: ' . $e->getMessage());
    antwort(500, [
        'ok' => false,
        'meldung' => 'Die Anfrage konnte nicht gespeichert werden. Bitte versuche es später erneut.',
    ]);
}