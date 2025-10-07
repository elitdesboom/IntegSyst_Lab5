/**
  * @file     app.js
  * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
  * @version  1
  * @date     23/09/2025
  * @brief    Laboratoire 5 - Intégration de systèmes - Liste d'objet en MQTT
  */

const PORT = 8080;
var express = require('express');
var app = express();

app.set('view engine', 'ejs');
app.set('views', './views');

app.use(express.static('./public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const { Item } = require('./models/items');
const { ItemList } = require('./models/itemsList');

const itemList = new ItemList();

// Middleware d'init (par défaut aucune erreur)
app.use((req,res,next)=>{
  if (typeof res.locals.error === 'undefined') res.locals.error = null;
  next();
});

app.get('/', (req, res) => {
    res.render('pages/accueil', { items: itemList.tab, error: null });
});

app.get('/accueil', (req,res)=>{
    res.redirect('/');
});

app.post('/add', (req, res) => {
    const { nom, prix } = req.body;
    const val = parseFloat(prix);
    if (!nom || isNaN(val)) {
        return res.render('pages/accueil', { items: itemList.tab, error: 'Nom ou prix invalide' });
    }
    const item = new Item(null, nom, val);
    itemList.add(item);
    return res.redirect('/'); // pas de bandeau de succès
});

app.post('/removeById', (req, res) => {
    const id = Number(req.body.id);
    if (isNaN(id)) {
        return res.render('pages/accueil', { items: itemList.tab, error: 'ID invalide' });
    }
    const removed = itemList.removeItemById(id);
    if (!removed) {
        return res.render('pages/accueil', { items: itemList.tab, error: `Aucun item avec l'ID ${id}` });
    }
    return res.redirect('/'); // succès silencieux
});

app.post('/removeByName', (req, res) => {
    const nom = req.body.nom;
    if (!nom) {
        return res.render('pages/accueil', { items: itemList.tab, error: 'Nom requis' });
    }
    const removed = itemList.removeItemByName(nom);
    if (!removed) {
        return res.render('pages/accueil', { items: itemList.tab, error: `Aucun item nommé "${nom}"` });
    }
    return res.redirect('/'); // succès silencieux
});

// 404 handler
app.use(function (req, res, next) 
{
    res.status(404)
    res.render("pages/404.ejs");
});

// Start server
let server = app.listen(PORT, function()
{
    console.log("Serveur à l'écoute sur le port " + PORT);
});

