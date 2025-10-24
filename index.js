const express = require('express')
const app = express()
const cors = require('cors')
require('dotenv').config()
const mongoose = require('mongoose');
app.use(cors()); // uses cors middleware to allow cross-origin resources 
app.use(express.urlencoded({extended: true})); // to parse the form data in req.body but app.use(express.json()) is used to parse json data from req.body (client to server) 
app.use(express.json())
app.use(express.static('public'));
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true 
}) 
.then(() => {  
    console.log('✅ Connected to MongoDB!');  
  })
  .catch(err => {     
    console.error('❌ Connection failed:', err); 
    process.exit(1); 
  });   

const userSchema = new mongoose.Schema({
  username: {type: String, required: true}
});

const exerciseSchema = new mongoose.Schema({
  userId: {type: String, required: true},
  description: {type: String, required: true},
  duration: {type: Number, required: true},
  date: {type: Date, required: true}
})
const Exercise = mongoose.model('Exercise', exerciseSchema);
const User = mongoose.model('User', userSchema);

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html') // sending the ndex.html file to the client/user or browser
});
  
app.post('/api/users', async function(req, res){
  const userObj = new User({username: req.body.username});
  try {
    const user = await userObj.save();
    res.json(user);
  } catch(err){
    console.log(err)   
  } 
  
})

app.post('/api/users/:_id/exercises', async (req, res)=>{ // consider plular for excercises
  const userId = req.params._id;
  const description = req.body.description;
  const duration = parseInt(req.body.duration);
  let date = req.body.date ? new Date(req.body.date) : new Date();

  try {
    const user = await User.findById(userId); //to find user by id from the User collection 
    if(!user){
      return res.send('User not found')
    } else{
      const exerciseObj = new Exercise({
        userId: user._id,
        description: description,
        duration: duration, 
        date: date
      })
    const exercise = await exerciseObj.save(); 
    res.json({_id: user._id, username: user.username, date: new Date(exercise.date).toDateString(), duration: exercise.duration, description: exercise.description})
    }
 
     } catch(err){
    console.log(err)
    res.send('There is problem on saving exercise data')
  }
  
})

app.get('/api/users', async (req, res)=>{
  try{
    const users = await User.find({});
    res.json(users);
  } catch(err){
      console.log(err)
  }
}) 
 
app.get("/api/users/:_id/logs", async (req, res)=>{
  const { from, to, limit} = req.query; // destructuring assignment to the get the values from the query parameters
  const userId = req.params._id;
  try{
    const user = await User.findById(userId);
    if(!user){
      return res.send('User not founs') 
    }
    if(!from && !to && !limit){
      const exercises = await Exercise.find({userId: userId});
      return res.json({
        _id: user._id,
        username: user.username,
        count: exercises.length,
        log: exercises.map((e)=>{
          return {
            description: e.description,
            duration: e.duration,
            date: e.date.toDateString()
          } 
        })
      })
    } else{ 
      let dateFilter = {};
      let limitFiller = 0;
      if(from) dateFilter.$gte = new Date(from);
      if(to) dateFilter.$lte = new Date(to); 
      if(limit) limitFiller = parseInt(limit);
      
      const exercises = await Exercise.find(limitFiller ? {userId: userId} : {userId: userId, date: dateFilter}).limit(limit ? limitFiller : 0).exec();
      return res.json({  
        _id: user._id,
        username: user.username,
        count: exercises.length,
        log: exercises.map((e)=>{ 
          return {
            description: e.description,
            duration: e.duration,
            date: e.date.toDateString()
          }
        }) 
      });    
    }
  }catch(err){
        console.log(err)
        res.send('There is a problem in fetching the excersice log')
  }
})


const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
