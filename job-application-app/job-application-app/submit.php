<?php
header('Content-Type: application/json; charset=utf-8');
date_default_timezone_set('Asia/Kolkata');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'POST only.']);
    exit;
}

function clean($v) { return trim(strip_tags((string)$v)); }
function arr($k)   { return array_map('clean', (array)($_POST[$k] ?? [])); }
function fdate($s) { $d = DateTime::createFromFormat('Y-m-d', $s); return $d ? $d : null; }

$name = clean($_POST['fullName'] ?? '');   $email = clean($_POST['email'] ?? '');
$phone = clean($_POST['phone'] ?? '');     $dob = fdate(clean($_POST['dob'] ?? ''));
$gender = clean($_POST['gender'] ?? '');   $city = clean($_POST['city'] ?? '');
$address = clean($_POST['address'] ?? ''); $position = clean($_POST['position'] ?? '');
$jobType = clean($_POST['jobType'] ?? ''); $salary = clean($_POST['salary'] ?? '');
$avail = fdate(clean($_POST['availability'] ?? ''));
$relocate = clean($_POST['relocate'] ?? 'Yes');
$fresher = !empty($_POST['fresher']);
$linkedin = clean($_POST['linkedin'] ?? ''); $why = clean($_POST['why'] ?? '');
$skills = array_values(array_filter(array_map('trim', explode(',', clean($_POST['skills'] ?? '')))));

$errors = [];
if (!preg_match("/^[A-Za-z .'-]{3,}$/", $name))            $errors['fullName'] = 'Enter your full name (letters only).';
if (!filter_var($email, FILTER_VALIDATE_EMAIL))            $errors['email'] = 'Enter a valid email address.';
if (!preg_match('/^[6-9]\d{9}$/', $phone))                 $errors['phone'] = 'Enter a 10-digit mobile number.';
if (!$dob || $dob >= new DateTime())                       $errors['dob'] = 'Choose a valid date of birth.';
if (!in_array($gender, ['Female', 'Male', 'Other'], true)) $errors['gender'] = 'Select a gender.';
if (strlen($city) < 2)                                     $errors['city'] = 'Enter your current city.';
if (strlen($address) < 10)                                 $errors['address'] = 'Enter your full address.';
if ($position === '')                                      $errors['position'] = 'Choose a position.';
if ($jobType === '')                                       $errors['jobType'] = 'Choose an employment type.';
if (!$avail)                                               $errors['availability'] = 'Choose a joining date.';
if ($salary !== '' && !is_numeric($salary))                $errors['salary'] = 'Salary must be a number.';
if (!$skills)                                              $errors['skills'] = 'Add at least one skill.';
if ($linkedin !== '' && !filter_var($linkedin, FILTER_VALIDATE_URL)) $errors['linkedin'] = 'Enter a valid URL.';
if (empty($_POST['declaration']))                          $errors['declaration'] = 'Please accept the declaration.';

// Education
$education = [];
$deg = arr('edu_degree'); $ins = arr('edu_inst'); $yr = arr('edu_year'); $sc = arr('edu_score');
foreach ($deg as $i => $dg) {
    if ($dg === '' && ($ins[$i] ?? '') === '') continue;
    if (!preg_match('/^(19|20)\d{2}$/', $yr[$i] ?? '') || ($ins[$i] ?? '') === '') {
        $errors['edu'] = 'Fill degree, college and a valid year for each qualification.'; break;
    }
    $education[] = ['degree' => $dg, 'institution' => $ins[$i], 'year' => $yr[$i], 'score' => $sc[$i] ?? ''];
}
if (!$education && !isset($errors['edu'])) $errors['edu'] = 'Add at least one qualification.';

// Experience
$experience = [];
if (!$fresher) {
    $co = arr('exp_company'); $ro = arr('exp_role'); $fr = arr('exp_from'); $to = arr('exp_to'); $ds = arr('exp_desc');
    foreach ($co as $i => $c) {
        if ($c === '' && ($ro[$i] ?? '') === '') continue;
        if ($c === '' || ($ro[$i] ?? '') === '') { $errors['exp'] = 'Each job needs a company and a title.'; break; }
        $experience[] = ['company' => $c, 'role' => $ro[$i], 'from' => $fr[$i] ?? '', 'to' => $to[$i] ?? '', 'description' => $ds[$i] ?? ''];
    }
    if (!$experience && !isset($errors['exp'])) $errors['exp'] = 'Add at least one job, or tick the fresher box.';
}

// Resume upload (validated, not stored: free cloud disks are temporary)
$resume = null;
if (!isset($_FILES['resume']) || $_FILES['resume']['error'] !== UPLOAD_ERR_OK) {
    $errors['resume'] = 'Upload your resume (max 2 MB).';
} else {
    $f = $_FILES['resume'];
    $ext = strtolower(pathinfo($f['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, ['pdf', 'doc', 'docx'], true))  $errors['resume'] = 'Only PDF, DOC or DOCX files are allowed.';
    elseif ($f['size'] > 2 * 1024 * 1024)               $errors['resume'] = 'File must be 2 MB or smaller.';
    else $resume = ['name' => clean(basename($f['name'])), 'sizeKb' => round($f['size'] / 1024, 1)];
}

if ($errors) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Please fix the highlighted fields.', 'errors' => $errors]);
    exit;
}

echo json_encode(['success' => true, 'data' => [
    'reference' => 'APP-' . strtoupper(substr(md5($email . microtime()), 0, 8)),
    'submittedAt' => date('d M Y, h:i A'),
    'fullName' => $name, 'email' => $email, 'phone' => $phone,
    'dob' => $dob->format('d M Y'), 'gender' => $gender, 'city' => $city, 'address' => $address,
    'position' => $position, 'jobType' => $jobType, 'salary' => $salary,
    'availability' => $avail->format('d M Y'), 'relocate' => $relocate,
    'education' => $education, 'fresher' => $fresher, 'experience' => $experience,
    'skills' => $skills, 'linkedin' => $linkedin, 'resume' => $resume, 'why' => $why,
]]);
