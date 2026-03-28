const express = require("express")
const mysql = require("mysql2")
const bodyParser = require("body-parser")
const multer = require("multer")
const cors = require("cors")
const path = require("path")

const app = express()

app.use(cors())
app.use(bodyParser.json())
app.use(bodyParser.urlencoded({extended:true}))
app.use(express.static("public"))
app.use("/uploads",express.static("uploads"))

/* =========================
   MYSQL DATABASE CONNECT
========================= */

const db = mysql.createConnection({

host:"localhost",
user:"root",
password:"",
database:"bank_system"

})

db.connect(err=>{

if(err){
console.log("Database gagal connect",err)
}else{
console.log("Database berhasil connect")
}

})

/* =========================
   MULTER UPLOAD CONFIG
========================= */

const storage = multer.diskStorage({

destination:function(req,file,cb){
cb(null,"uploads/")
},

filename:function(req,file,cb){
const name = Date.now() + path.extname(file.originalname)
cb(null,name)
}

})

const upload = multer({storage:storage})


/* =========================
   REGISTER
========================= */

app.post("/register",(req,res)=>{

const {username,password} = req.body

/* CEK USERNAME DULU */

db.query(
"SELECT * FROM users WHERE username=?",
[username],
(err,result)=>{

if(result.length > 0){

return res.send({
status:"exist",
message:"Username sudah digunakan"
})

}

/* JIKA BELUM ADA BARU INSERT */

db.query(
"INSERT INTO users(username,password) VALUES(?,?)",
[username,password],
(err,result)=>{

if(err){
console.log(err)
return res.send({status:"error"})
}

res.send({status:"ok"})

})

})

})


/* =========================
   LOGIN
========================= */

app.post("/login",(req,res)=>{

const {username,password} = req.body

db.query(
"SELECT * FROM users WHERE username=? AND password=?",
[username,password],
(err,result)=>{

if(result.length > 0){

res.send({
status:"ok",
user:result[0],
role:result[0].role   // ← ini penting
})

}else{

res.send({status:"fail"})

}

})

})

/* =========================
   GET SALDO USER
========================= */

app.get("/saldo/:username",(req,res)=>{

const username = req.params.username

db.query(
"SELECT saldo FROM users WHERE username=?",
[username],
(err,result)=>{

res.send(result[0])

})

})

/* =========================
   DEPOSIT REQUEST
========================= */

app.post("/deposit",upload.single("proof"),(req,res)=>{

const {username,amount} = req.body
const proof = req.file.filename

db.query(
`INSERT INTO transactions(username,type,amount,status,proof)
VALUES(?,?,?,'pending',?)`,
[username,"deposit",amount,proof],
(err)=>{

if(err){
console.log(err)
return res.send({status:"error"})
}

res.send({status:"pending"})

})

})

/* =========================
   WITHDRAW REQUEST
========================= */

app.post("/withdraw",(req,res)=>{

const {username,amount} = req.body

db.query(
`INSERT INTO transactions(username,type,amount,status)
VALUES(?,?,?,'pending')`,
[username,"withdraw",amount],
(err)=>{

if(err){
console.log(err)
return res.send({status:"error"})
}

res.send({status:"pending"})

})

})

/* =========================
   ADMIN LIHAT TRANSAKSI
========================= */

app.get("/transactions",(req,res)=>{

db.query(
"SELECT * FROM transactions ORDER BY id DESC",
(err,result)=>{

res.send(result)

})

})

/* =========================
   ADMIN APPROVE DEPOSIT
========================= */

app.post("/approveDeposit",(req,res)=>{

const {id} = req.body

db.query(
"SELECT * FROM transactions WHERE id=?",
[id],
(err,result)=>{

const trx = result[0]

db.query(
"UPDATE users SET saldo = saldo + ? WHERE username=?",
[trx.amount,trx.username]
)

db.query(
"UPDATE transactions SET status='approved' WHERE id=?",
[id]
)

res.send({status:"approved"})

})

})

/* =========================
   ADMIN APPROVE WITHDRAW
========================= */

app.post("/approveWithdraw",(req,res)=>{

const {id} = req.body

db.query(
"SELECT * FROM transactions WHERE id=?",
[id],
(err,result)=>{

const trx = result[0]

db.query(
"UPDATE users SET saldo = saldo - ? WHERE username=?",
[trx.amount,trx.username]
)

db.query(
"UPDATE transactions SET status='approved' WHERE id=?",
[id]
)

res.send({status:"approved"})

})

})

/* =========================
   RIWAYAT USER
========================= */

app.get("/history/:username",(req,res)=>{

const username = req.params.username

db.query(
"SELECT * FROM transactions WHERE username=? ORDER BY id DESC",
[username],
(err,result)=>{

res.send(result)

})

})



/* =========================
   START SERVER
========================= */

app.listen(3000,()=>{

console.log("Server running : http://localhost:3000")

})