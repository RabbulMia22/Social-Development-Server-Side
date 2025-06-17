const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const jwt = require('jsonwebtoken');
const admin = require("firebase-admin");
const cookieParser = require("cookie-parser");

const decoded = Buffer.from(process.env.FB_SERVICE_KEY, 'base64').toString('utf8');
const serviceAccount = JSON.parse(decoded);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const app = express();
const port = process.env.PORT || 3000;
app.use(cookieParser());


app.use(cors({
  origin: ['http://localhost:5173', 'https://social-development-e2439.web.app'],
  credentials: true,
  methods: ['GET', 'POST', 'DELETE', 'PUT', 'PATCH'],

  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
app.get('/', (req, res) => {
  res.send('Hello Worldkkkkk!');
});

const uri = `mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@usercluster.ol4exsn.mongodb.net/?retryWrites=true&w=majority&appName=userCluster`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});


const verifyFirebaseToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    req.user = decodedToken;

    next();
  } catch (error) {
    console.error('Token verification failed', error);
    res.status(403).json({ message: ' Invalid token' });
  }
};


async function run() {
  try {
    // await client.connect();
    // await client.db("admin").command({ ping: 1 });
    // console.log("Pinged your deployment. You successfully connected to MongoDB!");

    const eventCollection = client.db("socialDevelopmentDB").collection("event");
    const joinedEventCollection = client.db("socialDevelopmentDB").collection("joinedEvent");


    app.post('/events', async (req, res) => {
      const event = req.body;
      const result = await eventCollection.insertOne(event);
      res.send(result);
    });
    app.get('/public-events', async (req, res) => {
      const event = await eventCollection.find({}).toArray();
      console.log('Public events fetched:', event);
      
      res.send(event);
    });

    app.get('/events', verifyFirebaseToken, async (req, res) => {
      const creatorEmail = req.query.creatorEmail;
      const query = creatorEmail ? { email: creatorEmail } : {};
      const event = await eventCollection.find(query).toArray();
      res.send(event);
    });


    app.patch('/event/:id', async (req, res) => {
      const id = req.params.id;
      const updateData = req.body;
      const filter = { _id: new ObjectId(id) };
      const updateDoc = {
        $set: updateData,
      };
      const result = await eventCollection.updateOne(filter, updateDoc);
      res.send(result);
    });


    app.delete('/event/:id', async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const result = await eventCollection.deleteOne(filter);
      res.send(result);
    });


    app.get('/event/:id', async (req, res) => {
      const id = req.params.id;
      const event = await eventCollection.findOne({ _id: new ObjectId(id) });
      res.send(event);
    });

    app.post('/joined-events', async (req, res) => {
      const joinData = req.body;
      const result = await joinedEventCollection.insertOne(joinData);
      res.send(result);
    });


    app.get('/joined-events', async (req, res) => {
      const userEmail = req.query.email;
      const query = userEmail ? { userEmail: userEmail } : {};
      const joinedEvents = await joinedEventCollection.find(query).toArray();
      res.send(joinedEvents);
    });

  } finally {

  }
}
run().catch(console.dir);

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
