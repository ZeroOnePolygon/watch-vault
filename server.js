const express = require('express');
const { MongoClient } = require('mongodb');
const cors = require('cors');
const path = require('path');
const csv = require('csvtojson'); // เพิ่มตัวแปลง CSV

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // ส่งไฟล์หน้าเว็บ

const url = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017';
const dbName = 'watches';
const client = new MongoClient(url);

let db;

async function seedData() {
    const collection = db.collection('watchdb');
    const count = await collection.countDocuments();
    if (count === 0) {
        console.log("Empty DB! Seeding data from CSV...");
        const jsonArray = await csv().fromFile('./watches.csv');
        await collection.insertMany(jsonArray);
        console.log("✅ Database seeded with " + jsonArray.length + " watches.");
    }
}

async function startServer(retries = 5) {
    while (retries) {
        try {
            await client.connect();
            db = client.db(dbName);
            console.log('✅ Connected to MongoDB');
            
            await seedData(); // เรียกฟังก์ชันโหลดข้อมูล

            app.listen(port, () => {
                console.log(`🚀 Watch Vault: http://localhost:${port}`);
            });
            break;
        } catch (err) {
            console.error(`❌ DB Connection failed. Retrying... (${retries-1} left)`);
            retries -= 1;
            await new Promise(res => setTimeout(res, 5000));
        }
    }
}

// API Route
app.get('/api/watches', async (req, res) => {
    try {
        const { search, material } = req.query;
        let query = {};
        if (search) {
            query.$or = [
                { Brand: { $regex: search, $options: 'i' } },
                { Shape: { $regex: search, $options: 'i' } }
            ];
        }
        if (material) {
            query['Case material'] = { $regex: material, $options: 'i' };
        }
        const watches = await db.collection('watchdb').find(query).limit(50).toArray();
        res.json(watches);
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

startServer();