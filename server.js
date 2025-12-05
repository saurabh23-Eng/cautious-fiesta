const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname)));

// Helper functions for data persistence
function loadData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const data = fs.readFileSync(DATA_FILE, 'utf8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error('Error loading data:', error);
    }
    return { users: [], workers: [] };
}

function saveData(data) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('Error saving data:', error);
    }
}

// Data
const serviceTypes = [
    { id: 'plumber', name: 'Plumber', icon: '🔧' },
    { id: 'electrician', name: 'Electrician', icon: '⚡' },
    { id: 'cleaner', name: 'House Cleaner', icon: '🧹' },
    { id: 'carpenter', name: 'Carpenter', icon: '🔨' },
    { id: 'painter', name: 'Painter', icon: '🎨' },
    { id: 'gardener', name: 'Gardener', icon: '🌱' },
    { id: 'cook', name: 'Cook', icon: '👨‍🍳' },
    { id: 'babysitter', name: 'Babysitter', icon: '👶' }
];

let { users, workers } = loadData();

// Routes

// Get all services
app.get('/api/services', (req, res) => {
    res.json(serviceTypes);
});

// Get workers (optional filter by service)
app.get('/api/workers', (req, res) => {
    const { service } = req.query;
    if (service) {
        const filteredWorkers = workers.filter(w => w.service === service);
        res.json(filteredWorkers);
    } else {
        res.json(workers);
    }
});

// Register
app.post('/api/register', (req, res) => {
    const { name, email, password, type, service, rate, phone } = req.body;

    if (users.find(u => u.email === email)) {
        return res.status(400).json({ message: 'Email already registered' });
    }

    const newUser = {
        id: Date.now(),
        name,
        email,
        password,
        type
    };

    if (type === 'worker') {
        newUser.service = service;
        newUser.rate = rate;
        newUser.phone = phone;

        // Add to workers list
        workers.push({
            id: newUser.id,
            name: newUser.name,
            service: newUser.service,
            rating: 5.0,
            reviews: 0,
            experience: 'New',
            hourlyRate: newUser.rate,
            phone: newUser.phone,
            email: newUser.email,
            bio: 'New joiner',
            distance: '0.1' // Mock distance
        });
    }

    users.push(newUser);
    saveData({ users, workers }); // Save to file
    res.status(201).json({ message: 'Registration successful', user: newUser });
});

// Login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        res.json({ message: 'Login successful', user });
    } else {
        res.status(401).json({ message: 'Invalid email or password' });
    }
});

// Delete Account
app.delete('/api/delete-account', (req, res) => {
    const { email } = req.body;
    console.log('Received delete request for:', email);
    
    const userIndex = users.findIndex(u => u.email === email);
    if (userIndex === -1) {
        console.log('User not found in users array');
        return res.status(404).json({ message: 'User not found' });
    }

    const user = users[userIndex];
    console.log('Deleting user:', user);
    
    // Remove from users array
    users.splice(userIndex, 1);

    // If worker, remove from workers array
    if (user.type === 'worker') {
        const workerIndex = workers.findIndex(w => w.email === email);
        if (workerIndex !== -1) {
            workers.splice(workerIndex, 1);
        }
    }

    saveData({ users, workers });
    console.log('Account deleted and data saved');
    res.json({ message: 'Account deleted successfully' });
});

// Reset Password
app.post('/api/reset-password', (req, res) => {
    const { email, newPassword } = req.body;
    
    const user = users.find(u => u.email === email);
    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }

    user.password = newPassword;
    saveData({ users, workers });
    
    res.json({ message: 'Password reset successfully' });
});

// Booking
app.post('/api/book', (req, res) => {
    const { workerId, dateTime, notes, userEmail } = req.body;
    // In a real app, save booking to database
    console.log(`Booking received: Worker ${workerId}, Date: ${dateTime}, User: ${userEmail}`);
    res.json({ message: 'Booking confirmed' });
});

// Serve the HTML file for the root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'serviceconnect-html.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
