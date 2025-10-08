class ItemList 
{
    constructor() 
    {
        this.tab = [];
        this.nextId = 1;
    }

    add(item) 
    {
        item.id = this.nextId++;
        this.tab.push(item);
    }

    getLength() 
    {
        return this.tab.length;
    }

    getLastItemId() 
    {
        if (this.tab.length === 0) return null;
        return this.tab[this.tab.length - 1].id;
    }

    removeItemById(id) 
    {
        const index = this.tab.findIndex(item => item.id === id);
        if (index !== -1) 
        {
            this.tab.splice(index, 1);
            return 1;
        }
        return 0;
    }

    removeItemByName(nom) 
    {
        const index = this.tab.findIndex(item => item.nom === nom);
        if (index !== -1) {
            this.tab.splice(index, 1);
            return 1;
        }
        return 0;
    }
}

// Pour l'utilisation avec Node.js 
module.exports = { ItemList };