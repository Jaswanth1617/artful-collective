require("dotenv").config();

const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const pool = require("./database");

const app = express();

app.use(cors());
app.use(express.json());

// Save Enrollment
app.post(["/api/enroll", "/enroll"], async (req, res) => {

    try {

        const {
            fullname,
            age,
            mobile,
            email,
            city,
            program,
            batch,
            experience,
            whyjoin
        } = req.body;

        const result = await pool.query(
            `INSERT INTO enrollments
            (fullname, age, mobile, email, city, program, batch, experience, whyjoin)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
            RETURNING id`,
            [
                fullname,
                age,
                mobile,
                email,
                city,
                program,
                batch,
                experience,
                whyjoin
            ]
        );

        res.json({
            success: true,
            id: result.rows[0].id
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            success: false,
            error: err.message
        });

    }

});

// View all enrollments
app.get(["/api/enrollments", "/enrollments"], async (req, res) => {

    try {

        const result = await pool.query(
            "SELECT * FROM enrollments ORDER BY created_at DESC"
        );

        res.json(result.rows);

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});

// Save Contact Enquiry
app.post(["/api/contact", "/contact"], async (req, res) => {
    try {
        const {
            fullname,
            email,
            phone,
            city,
            role,
            interests,
            enquiry,
            contact_method
        } = req.body;

        const result = await pool.query(
            `INSERT INTO contact_enquiries
            (fullname, email, phone, city, role, interests, enquiry, contact_method)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
            RETURNING id`,
            [fullname, email, phone, city, role, interests, enquiry, contact_method]
        );

        res.json({
            success: true,
            id: result.rows[0].id
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            success: false,
            error: err.message
        });
    }
});

// View all contact enquiries
app.get(["/api/contact-enquiries", "/contact-enquiries"], async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM contact_enquiries ORDER BY created_at DESC"
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const distDir = path.join(__dirname, "dist");
if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get("/{*splat}", (req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
    });
}

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});