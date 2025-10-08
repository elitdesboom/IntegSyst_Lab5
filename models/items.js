/**
  * @file     item.ejs
  * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
  * @version  1
  * @date     07/10/2025
  * @brief    Laboratoire 5 - Intégration de systèmes - Détails d'un item
  */

class Item 
{
    constructor(id, nom, prix) 
    {
        this.id = id;
        this.nom = nom;
        this.prix = prix;
        const date = new Date();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        const yyyy = date.getFullYear();
        this.dateCreation = `${mm}/${dd}/${yyyy}`;
    }
}

// Pour l'utilisation avec Node.js 
module.exports = { Item };