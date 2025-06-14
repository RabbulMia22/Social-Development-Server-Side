const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const app = express();
const port = process.env.PORT || 3000;
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello Worldkkkkk!');
});

const uri = `mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@usercluster.ol4exsn.mongodb.net/?retryWrites=true&w=majority&appName=userCluster`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
    const eventCollection = client.db("socialDevelopmentDB").collection("event");
    const joinedEventCollection = client.db("socialDevelopmentDB").collection("joinedEvent");

    app.post('/events', async (req, res) => {
      const event = req.body;
      const result = await eventCollection.insertOne(event);
      res.send(result);
    });

    app.get('/events', async (req, res) => {
      const creatorEmail = req.query.creatorEmail;
      const query = creatorEmail ? { email: creatorEmail } : {};
      const event = await eventCollection.find(query).toArray();
      console.log('Recived', req.query);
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
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});