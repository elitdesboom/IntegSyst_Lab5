/**
  * @file     app.js
  * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
  * @version  1
  * @date     07/10/2025
  * @brief    Laboratoire 5 - Intégration de systèmes - Serveur Express avec formulaires pour une liste d'items en MQTT
  */

const PORT = 8080; //Variable constante pour le port

//Importation des modules nécessaires
var express = require('express'); //Importation du module express
var mqtt = require('mqtt'); //Importation du module MQTT

var app = express(); //Création de l'application express
var client  = mqtt.connect('mqtt://127.0.0.1:1883'); //Connexion au broker MQTT local

app.set('view engine', 'ejs'); //Utilisation du moteur de template EJS
app.set('views', './views'); //Dossier des vues

//Middleware ejs et express
app.use(express.static('./public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

//Classes des items importés
const { Item } = require('./models/items');
const { ItemList } = require('./models/itemsList');
const itemList = new ItemList();

//Middleware d'init pour les erreurs
app.use((req,res,next)=>
{
  if (typeof res.locals.error === 'undefined') res.locals.error = null;
  next();
});

//Routes de bases de l'application
app.get('/', (req, res) => 
{
  res.render('pages/accueil', { items: itemList.tab, error: null });
});

app.get('/accueil', (req,res)=>
{
  res.redirect('/');
});

let server = app.listen(PORT, function()
{
  console.log("Serveur à l'écoute sur le port " + PORT);
});

const { Server } = require('socket.io');
const io = new Server(server);

io.sockets.on('connection', function (socket) 
{
  console.log('Un client est connecté via Socket.io !');
});


client.subscribe('Item/#');

client.on('message', function (topic, message)
{
  const txt = message.toString().trim();
  console.log(topic);
  console.log(txt);

  if (topic === 'Item/Module/New')
  {
    const parts = txt.split(',');
    if (parts.length >= 2)
    {
        const nom = parts[0].trim();
        const prix = parseFloat(parts[1].trim());
        if (nom && !isNaN(prix))
        {
            const item = new Item(null, nom, prix);
            itemList.add(item);
            console.log(`[MQTT] Nouvel item ajouté: ${item.id} ${item.nom} ${item.prix}`);
        }  
        else 
        {
            console.warn('[MQTT] Format invalide (prix ou nom)');
        }
        }
        else 
        {
            console.warn('[MQTT] Message invalide (attendu: "nom, prix")');
        }
  }

  if (topic === 'Item/Module/Delete/Id') 
  {
    const id = Number(txt);
    if (!isNaN(id))
    {
      const removed = itemList.removeItemById(id);
      if (removed) 
      {
        console.log(`[MQTT] Item supprimé (ID): ${id}`);
        client.publish('Item/Web/Delete/Id', id.toString());
      } 
      else 
      {
        console.warn(`[MQTT] Aucun item ID ${id}`);
      }
    } 
    else 
    {
      console.warn('[MQTT] ID invalide');
    }
  }

  if (topic === 'Item/Module/Delete/Name') 
  {
    const nom = txt;
    if (nom) 
    {
      const removed = itemList.removeItemByName(nom);
      if (removed) 
      {
        console.log(`[MQTT] Item supprimé (Nom): ${nom}`);
        client.publish('Item/Web/Delete/Name', nom);
      } 
      else 
      {
        console.warn(`[MQTT] Aucun item nommé "${nom}"`);
      }
    } 
    else 
    {
      console.warn('[MQTT] Nom invalide');
    }
  }

  io.sockets.emit('refreshPage', { topic, message: txt });
});


//Formulaire d'ajout d'items
app.post('/add', (req, res) => 
{
    const { nom, prix } = req.body;
    const val = parseFloat(prix);
    if (!nom || isNaN(val)) 
    {
        return res.render('pages/accueil', { items: itemList.tab, error: 'Nom ou prix invalide' });
    }
    const item = new Item(null, nom, val);
    itemList.add(item);
    const data = `${item.id},${item.dateCreation},${item.nom},${item.prix}`;
    client.publish('Item/Web/New', data); //Publication sur le topic 
    return res.redirect('/');
});

//Formulaires de suppression d'items
app.post('/removeById', (req, res) => 
{
    const id = Number(req.body.id);
    if (isNaN(id)) 
    {
        return res.render('pages/accueil', { items: itemList.tab, error: 'ID invalide' });
    }
    const removed = itemList.removeItemById(id); //Suppression de l'item par son ID
    if (!removed)
    {
        return res.render('pages/accueil', { items: itemList.tab, error: `Aucun item avec l'ID ${id}` });
    }
    client.publish('Item/Web/Delete/Id', id.toString()); // Publication MQTT de l'ID supprimé
    return res.redirect('/'); //Redirect vers la page d'accueil
});

//Forumulaire de suppression par nom
app.post('/removeByName', (req, res) => 
{
    const nom = req.body.nom;
    if (!nom) 
    {
        return res.render('pages/accueil', { items: itemList.tab, error: 'Nom requis' });
    }
    const removed = itemList.removeItemByName(nom); //Suppression de l'item par son nom
    if (!removed)  
    {
        return res.render('pages/accueil', { items: itemList.tab, error: `Aucun item nommé "${nom}"` });
    }
    client.publish('Item/Web/Delete/Name', nom); // Publication MQTT du nom supprimé
    return res.redirect('/'); //Redirect vers la page d'accueil
});

//Gestion des erreurs 404
app.use(function (req, res, next) 
{
    res.status(404)
    res.render("pages/404.ejs");
});

client.on('connect', function () 
{ 
    console.log("Client connecté au serveur MQTT!"); 
}); 

