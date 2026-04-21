const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// --- CONEXIÓN A LA BASE DE DATOS ---
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("\n╔════════════════════════════════════════╗");
        console.log("║    🟢 SYSTEM: DATABASE CONNECTED       ║");
        console.log("║    📍 PROVIDER: MongoDB Atlas          ║");
        console.log("╚════════════════════════════════════════╝");
    })
    .catch(err => console.error("🔴 CONNECTION ERROR:", err.message));

// --- ESQUEMA DE DATOS ---
const EntrenamientoSchema = new mongoose.Schema({
    texto_dictado: String,
    distancia_km: Number,
    tiempo_min: Number,
    // CAMBIO: Formato ISO (YYYY-MM-DD) para que Android agrupe por calendario real
    fecha: { type: String, default: () => new Date().toISOString().split('T')[0] },
    timestamp: { type: Date, default: Date.now }
});

const Entrenamiento = mongoose.model('Entrenamiento', EntrenamientoSchema);

// --- API ENDPOINTS ---

// 1. OBTENER RESUMEN SEMANAL (Visualización Pro mejorada)
app.get('/api/entrenamientos/semanal', async (req, res) => {
    try {
        const registros = await Entrenamiento.find();
        const resumen = registros.reduce((acc, curr) => {
            acc.totalKm += curr.distancia_km || 0;
            acc.totalMin += curr.tiempo_min || 0;
            acc.cantidad += 1;
            return acc;
        }, { totalKm: 0, totalMin: 0, cantidad: 0 });

        // LOG TIPO DASHBOARD EN TU CONSOLA
        console.log("\n📊 [ANALYTICS ENGINE] - SEMANA ACTUAL");
        console.log("┌────────────────────────────────────────┐");
        console.log(`│ Total Sesiones:   ${resumen.cantidad.toString().padEnd(20)} │`);
        console.log(`│ Km Acumulados:    ${(resumen.totalKm.toFixed(2) + " km").padEnd(20)} │`);
        console.log(`│ Tiempo Total:     ${(resumen.totalMin + " min").padEnd(20)} │`);
        console.log("└────────────────────────────────────────┘");
        
        res.json(resumen);
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// 2. OBTENER REGISTROS (GET)
app.get('/api/entrenamientos', async (req, res) => {
    try {
        const registros = await Entrenamiento.find().sort({ timestamp: -1 });
        res.json(registros);
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// 3. RECIBIR REGISTRO (POST)
app.post('/api/entrenamientos', async (req, res) => {
    try {
        // Si el cuerpo no trae fecha, se genera automáticamente una válida para el calendario
        if (!req.body.fecha) {
            req.body.fecha = new Date().toISOString().split('T')[0];
        }

        const nuevo = new Entrenamiento(req.body);
        await nuevo.save();

        console.log("\n" + "⚡".repeat(15));
        console.log("📥 DATA INGESTION SUCCESS");
        console.log(`📝 "${nuevo.texto_dictado}"`);
        console.log(`🏃 ${nuevo.distancia_km} km | ⏱️ ${nuevo.tiempo_min} min | 📅 ${nuevo.fecha}`);
        console.log("⚡".repeat(15));

        res.status(201).json(nuevo);
    } catch (error) { res.status(400).json({ error: error.message }); }
});

// 4. EDITAR (PUT)
app.put('/api/entrenamientos/:id', async (req, res) => {
    try {
        const actualizado = await Entrenamiento.findByIdAndUpdate(req.params.id, req.body, { new: true });
        console.log(`\n✏️  [UPDATE] ID: ${req.params.id} -> SUCCESS`);
        res.json(actualizado);
    } catch (error) { res.status(400).json({ error: error.message }); }
});

// 5. ELIMINAR (DELETE)
app.delete('/api/entrenamientos/:id', async (req, res) => {
    try {
        await Entrenamiento.findByIdAndDelete(req.params.id);
        console.log(`\n🗑️  [DELETE] ID: ${req.params.id} -> REMOVED`);
        res.json({ mensaje: "Registro eliminado" });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 TRAINING HUB API IS LIVE ON PORT ${PORT}`);
    console.log(`📡 ESCUCHANDO CONEXIONES DE ANDROID...`);
});