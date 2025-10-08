/**
  * @file     accueil.ejs
  * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
  * @version  1
  * @date     07/10/2025
  * @brief    Laboratoire 5 - Intégration de systèmes - Page d'accueil
  * @details  Page affichée lors de la connexion à l'application qui contient un liste des items
  *           avec des formulaires pour ajouter, supprimer et modifier des items. Le tout est mis 
  *           à jour en temps réel via Socket.io et MQTT.
  */

const PORT = 8080; // Port d'écoute du serveur

//Imporatation des modules
var express = require('express');
var mqtt = require('mqtt');
var app = express();

var client = mqtt.connect('mqtt://127.0.0.1:1883'); // Connexion au broker MQTT

app.set('view engine', 'ejs');
app.set('views', './views');

//Middlewares
app.use(express.static('./public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

//Importation des classes dans /models
const { Item } = require('./models/items');
const { ItemList } = require('./models/itemsList');
const itemList = new ItemList();

//Mettre les erreurs de formulaire à null au début
app.use(function (req, res, next)
{
  if (typeof res.locals.error === 'undefined') res.locals.error = null;
  next();
});

//Routes gérées par le serveur
app.get('/', function (req, res)
{
  res.render('pages/accueil', { items: itemList.tab, error: null });
});

app.get('/accueil', function (req, res)
{
  res.redirect('/');
});

//Démarrage du serveur
let server = app.listen(PORT, function ()
{
  console.log("Serveur à l'écoute sur le port " + PORT);
});

//Configuration de Socket.io
const { Server } = require('socket.io');
const io = new Server(server);

io.sockets.on('connection', function (socket) 
{
  console.log('Un client est connecté via Socket.io !'); //Affichage console lorsqu'un client se connecte
});

client.subscribe('Item/#'); // S'abonner à tous les topics MQTT commençant par "Item/"

//Gestion des messages MQTT reçus pour la suppression et l'ajout d'items à la liste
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
        const data = `${item.id},${item.dateCreation},${item.nom},${item.prix}`;
        client.publish('Item/Web/New', data);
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
  else if (topic === 'Item/Module/Delete/Id')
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
  else if (topic === 'Item/Module/Delete/Name')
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

  io.sockets.emit('refreshPage', { topic, message: txt }); //Envoyer un message à tous les clients connectés via Socket.io pour rafraîchir la page
});

//Gestion des formulaires d'ajout, de suppression et de modification d'items
app.post('/add', function (req, res)
{
  const { nom, prix } = req.body;
  const val = parseFloat(prix);
  if (!nom || isNaN(val)) //Test pour voir si le prix est strictement un nombre
  {
    return res.render('pages/accueil', { items: itemList.tab, error: 'Nom ou prix invalide' });
  }
  const item = new Item(null, nom, val);
  itemList.add(item); // L'ID est assigné dans itemList.add() 
  const data = `${item.id},${item.dateCreation},${item.nom},${item.prix}`;
  client.publish('Item/Web/New', data); //Publier les détails de l'item ajouté via MQTT
  return res.redirect('/'); //Redirection vers la page d'accueil
});

app.post('/removeById', function (req, res)
{
  const id = Number(req.body.id); //Récupération de l'ID de l'item à supprimer
  if (isNaN(id)) //Test pour voir si l'ID est strictement un nombre
  {
    return res.render('pages/accueil', { items: itemList.tab, error: 'ID invalide' });
  }
  const removed = itemList.removeItemById(id); //Supprimer l'item selon son ID
  if (!removed)
  {
    return res.render('pages/accueil', { items: itemList.tab, error: `Aucun item avec l'ID ${id}` });
  }
  client.publish('Item/Web/Delete/Id', id.toString()); //Publier l'ID de l'item supprimé via MQTT
  return res.redirect('/'); //Redirection vers la page d'accueil
});

app.post('/removeByName', function (req, res)
{
  const nom = req.body.nom; //Récupération du nom de l'item à supprimer
  if (!nom)
  {
    return res.render('pages/accueil', { items: itemList.tab, error: 'Nom requis' });
  }
  const removed = itemList.removeItemByName(nom); //Supprimer l'item selon son nom
  if (!removed)
  {
    return res.render('pages/accueil', { items: itemList.tab, error: `Aucun item nommé "${nom}"` });
  }
  client.publish('Item/Web/Delete/Name', nom); //Publier le nom de l'item supprimé via MQTT
  return res.redirect('/'); //Redirection vers la page d'accueil
});

app.post('/update', function (req, res)
{
  const { id, nom, prix } = req.body; //Récupération des données du formulaire
  const idNum = Number(id);
  const prixNum = parseFloat(prix);
  if (isNaN(idNum) || !nom || isNaN(prixNum))
  {
    return res.render('pages/accueil', { items: itemList.tab, error: 'Données de modification invalides' });
  }
  const updated = itemList.updateItemById(idNum, nom.trim(), prixNum); //Mettre à jour l'item selon son ID
  if (!updated)
  {
    return res.render('pages/accueil', { items: itemList.tab, error: `Aucun item avec l'ID ${idNum}` });
  }
  client.publish('Item/Web/Update', idNum, nom.trim(), prixNum); //Publier le nom de l'item mis à jour via MQTT
  return res.redirect('/'); //Redirection vers la page d'accueil
});

//Gestion des erreurs 404
app.use(function (req, res, next)
{
  res.status(404);
  res.render('pages/404.ejs');
});

//Message de connexion au broker MQTT
client.on('connect', function ()
{
  console.log("Client connecté au serveur MQTT!");
});

