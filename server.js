const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const loki = require('lokijs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
// ملاحظة نقدية: استخدام المنفذ من البيئة المحيطة ضروري لـ Railway
const PORT = process.env.PORT || 3000;

// إعداد مجلد المرفقات
const uploadDir = './uploads/cvs';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// إعداد قاعدة البيانات
const db = new loki('remotely.db', {
    autoload: true,
    autoloadCallback: databaseInitialize,
    autosave: true, 
    autosaveInterval: 4000
});

let jobs, applications;

function databaseInitialize() {
    jobs = db.getCollection("jobs") || db.addCollection("jobs");
    applications = db.getCollection("applications") || db.addCollection("applications");
    console.log("Database initialized and ready.");
}

// إعداد رفع الملفات
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage: storage });

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// المسارات (API Routes)
app.get('/api/jobs', (req, res) => res.json(jobs.find()));

app.post('/api/jobs', (req, res) => {
    const newJob = jobs.insert({ ...req.body, id: Date.now() });
    res.status(201).json(newJob);
});

app.post('/api/apply', upload.single('resume'), (req, res) => {
    const application = applications.insert({
        ...req.body,
        resumePath: req.file ? req.file.filename : null,
        date: new Date()
    });
    res.status(201).json({ message: "Success" });
});

app.get('/api/applications/:jobId', (req, res) => {
    res.json(applications.find({ jobId: req.params.jobId }));
});
// هذا السطر يخبر السيرفر بتقديم ملف index.html عند الدخول للرابط الرئيسي
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));