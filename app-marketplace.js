
/* ---------------- DATA ---------------- */
const AREAS = {
  fr:["Marigot","Concordia","Agrément","Galisbay","Hameau du Pont","Saint-James","Bellevue","Sandy Ground","Baie Nettlé","Terres Basses","Grand Case","La Savane","Cul-de-Sac","Anse Marcel","Colombier","Rambaud","Saint-Louis","Friar's Bay","Quartier d'Orléans","Oyster Pond","Baie Orientale"],
  nl:["Philipsburg","Simpson Bay","Cole Bay","Maho","Beacon Hill","Cupecoy","Mullet Bay","Lowlands","Pelican Key","Cay Bay","Cay Hill","Little Bay","Belair","Point Blanche","Guana Bay","Dawn Beach","Oyster Pond","Dutch Quarter","Middle Region","Madame Estate","Sucker Garden","Belvedere","Defiance","St. Peters","Saunders","South Reward","Ebenezer","Cul de Sac","St. John's Estate","Mary's Estate / Mary's Fancy","Sentry Hill","Pond Island","Indigo Bay","Orange Grove","Billy Folly","Point Pirouette"]
};

const CATS = [
  {id:"all",  fr:"Toutes catégories",       en:"All categories"},
  {id:"voit", fr:"Véhicules",               en:"Vehicles"},
  {id:"scoot",fr:"Motos, scooters & vélos", en:"Motorbikes, scooters & bikes"},
  {id:"locvoit", fr:"Location de voitures", en:"Car rentals"},
  {id:"immo", fr:"Immobilier",              en:"Property"},
  {id:"elec", fr:"Électronique",            en:"Electronics"},
  {id:"meub", fr:"Maison & meubles",        en:"Home & furniture"},
  {id:"menag",fr:"Électroménager",          en:"Household equipment"},
  {id:"mode", fr:"Mode",                    en:"Fashion"},
  {id:"job",  fr:"Emploi",                  en:"Jobs"},
  {id:"serv", fr:"Services",                en:"Services"},
  {id:"beauty", fr:"Beauté",                en:"Beauty"},
  {id:"pets", fr:"Animaux",                 en:"Pets"},
  {id:"bat",  fr:"Bateaux",                 en:"Boats"},
  {id:"gaming", fr:"Jeux vidéo",            en:"Gaming"},
  {id:"lois", fr:"Loisirs & sport",         en:"Leisure & sport"},
  {id:"billet",fr:"Billetterie",            en:"Tickets"},
  {id:"food", fr:"Alimentation",            en:"Food & drinks"},
  {id:"dining", fr:"Restaurants & bars",    en:"Restaurants & bars"},
  {id:"tourism", fr:"Excursions & activités", en:"Tours & activities"},
  {id:"transport", fr:"Taxis & transferts", en:"Taxis & transfers"},
  {id:"pro",  fr:"Matériel pro",            en:"Business gear"},
  {id:"autres", fr:"Plus",                  en:"More"}
];
// Categories in alphabetical order of the shown language: "All" first, "More" last.
// Sorted in place, so every list built from CATS (rail, filters, post form, apps) follows.
function sortCats(lang){
  const pinned = {all:-1, autres:1};
  CATS.sort((a, b) => (pinned[a.id] || 0) - (pinned[b.id] || 0) || a[lang].localeCompare(b[lang], lang));
}

const CONDS = [
  {id:"neuf",  fr:"Neuf",           en:"New"},
  {id:"tbe",   fr:"Très bon état",  en:"Very good"},
  {id:"bon",   fr:"Bon état",       en:"Good"},
  {id:"corr",  fr:"État correct",   en:"Fair"},
  {id:"piece", fr:"Pour pièces",    en:"For parts"}
];

const SUBCATS = {
  dining:{fr:"Restaurants, bars & sorties",en:"Restaurants, bars & nightlife",groups:[
    {fr:"Manger & boire",en:"Food & drink venues",items:[
      {id:"restaurants",fr:"Restaurants / Bars",en:"Restaurants / Bars"},
      {id:"beach-clubs",fr:"Beach bars & clubs de plage",en:"Beach bars & beach clubs"},
      {id:"cafes",fr:"Cafés & salons de thé",en:"Cafés & tea rooms"},
      {id:"snack-food-trucks",fr:"Snacks & food trucks",en:"Snack bars & food trucks"},
      {id:"nightclubs",fr:"Clubs & vie nocturne",en:"Clubs & nightlife"},
        {id:"dining-other", fr:"Autre sortie", en:"Other venue"}
    ]}]},
  tourism:{fr:"Excursions & activités",en:"Tours & activities",groups:[
    {fr:"Découvrir l'île",en:"Explore the island",items:[
      {id:"boat-trips",fr:"Sorties bateau & îles voisines",en:"Boat trips & nearby islands"},
      {id:"diving-snorkeling",fr:"Plongée & snorkeling",en:"Diving & snorkeling"},
      {id:"watersports",fr:"Sports nautiques & jet-ski",en:"Water sports & jet skis"},
      {id:"guided-tours",fr:"Visites guidées & excursions",en:"Guided tours & excursions"},
      {id:"outdoor-adventures",fr:"Randonnées & aventures",en:"Hiking & adventures"},
      {id:"wellness-spa",fr:"Spa & bien-être",en:"Spa & wellness"},
        {id:"tourism-other", fr:"Autre activité", en:"Other activity"}
    ]}]},
  transport:{fr:"Taxis & transferts",en:"Taxis & transfers",groups:[
    {fr:"Se déplacer",en:"Getting around",items:[
      {id:"taxi-driver",fr:"Taxis & chauffeurs privés",en:"Taxis & private drivers"},
      {id:"airport-transfer",fr:"Transferts aéroport",en:"Airport transfers"},
      {id:"port-transfer",fr:"Transferts port & croisières",en:"Port & cruise transfers"},
      {id:"island-tour",fr:"Tour de l'île",en:"Island tour"},
      {id:"group-shuttle",fr:"Navettes & transport de groupes",en:"Shuttles & group transport"},
        {id:"delivery-courier", fr:"Livraison & coursier", en:"Delivery & courier"},
        {id:"transport-other", fr:"Autre transport", en:"Other transport"}
    ]}]},

  immo:{
    fr:"Immobilier",
    en:"Property",
    groups:[
      {fr:"Services utiles", en:"Useful services", items:[
        {id:"loan", fr:"Simuler votre prêt immobilier", en:"Mortgage simulator"},
        {id:"news", fr:"Actualité immobilière", en:"Property news"},
        {id:"all-immo", fr:"Tout Immobilier", en:"All property"}
      ]},
      {fr:"Ventes immobilières", en:"Property sales", items:[
        {id:"sale", fr:"À vendre", en:"For sale"},
        {id:"sale-apartment", fr:"Appartement", en:"Apartment"},
        {id:"sale-house", fr:"Maison", en:"House"},
        {id:"sale-land", fr:"Terrain", en:"Land"},
        {id:"sale-commercial", fr:"Local commercial à vendre", en:"Commercial property for sale"},
        {id:"immo-other", fr:"Autre bien immobilier", en:"Other property"}
      ]},
      {fr:"Locations", en:"Rentals", items:[
        {id:"rent", fr:"À louer", en:"For rent"},
        {id:"vacation-rental", fr:"Location saisonnière / courte durée", en:"Short-term rental"},
        {id:"short-term-studio", fr:"Studio courte durée", en:"Short-term studio"},
        {id:"short-term-apartment", fr:"Appartement courte durée", en:"Short-term apartment"},
        {id:"short-term-villa", fr:"Villa courte durée", en:"Short-term villa"},
        {id:"short-term-house", fr:"Maison courte durée", en:"Short-term house"},
        {id:"short-term-room", fr:"Chambre courte durée", en:"Short-term room"},
        {id:"hotel-guesthouse", fr:"Hôtels & maisons d’hôtes", en:"Hotels & guesthouses"},
        {id:"rent-apartment", fr:"Appartement", en:"Apartment"},
        {id:"rent-studio", fr:"Studio", en:"Studio"},
        {id:"rent-house", fr:"Maison", en:"House"},
        {id:"rent-parking", fr:"Parking", en:"Parking"},
        {id:"roommates", fr:"Colocations", en:"Roommates"},
        {id:"commercial", fr:"Commercial", en:"Commercial"},
        {id:"offices", fr:"Bureaux & commerces", en:"Offices & shops"}
      ]},
      {fr:"Immobilier neuf", en:"New developments", items:[
        {id:"new-property", fr:"Immobilier neuf", en:"New property"},
        {id:"new-apartment", fr:"Appartement neuf", en:"New apartment"},
        {id:"new-house", fr:"Maison neuve", en:"New house"},
        {id:"programs", fr:"Programmes logements neufs", en:"New housing programs"},
        {id:"developers", fr:"Promoteurs immobiliers", en:"Property developers"}
      ]}
    ]
  },
  locvoit:{
    fr:"Location de voitures", en:"Car rentals",
    groups:[{fr:"Type de location", en:"Rental type", items:[ // short list chosen by the owner, 2026-12-21
      {id:"rental-car", fr:"Location de voiture", en:"Car rental"},
      {id:"rental-vip", fr:"Service VIP", en:"VIP service"},
      {id:"rental-concierge", fr:"Services de conciergerie", en:"Concierge services"},
      {id:"rental-tour", fr:"Tours de l'île", en:"Island tours"},
      {id:"rental-other", fr:"Autre location", en:"Other rental"}
    ]}]
  },
  voit:{
    fr:"Véhicules",
    en:"Vehicles",
    groups:[
      {fr:"Véhicules", en:"Vehicles", items:[
        {id:"car-sale", fr:"Voitures", en:"Cars"},
        {id:"van-sale", fr:"Fourgons et fourgonnettes", en:"Vans"},
        {id:"truck-sale", fr:"Trucks / utilitaires", en:"Trucks"},
        {id:"vehicle-trailers", fr:"Remorques", en:"Trailers"},
        {id:"dealer-inventory", fr:"Inventaire concessionnaire", en:"Dealer inventory"},
        {id:"vehicle-other", fr:"Autre véhicule", en:"Other vehicle"}
      ]},
      {fr:"Pièces & accessoires", en:"Parts & accessories", items:[
        {id:"auto-parts", fr:"Pièces auto", en:"Car parts"},
        {id:"car-accessories", fr:"Pneus, jantes & accessoires auto", en:"Tyres, rims & car accessories"},
        {id:"truck-parts", fr:"Pièces utilitaires", en:"Truck parts"}
      ]},
      {fr:"Services", en:"Services", items:[
        {id:"mechanic", fr:"Réparation mécanique", en:"Mechanical repair"},
        {id:"auto-body-repair", fr:"Carrosserie", en:"Auto body repair"},
        {id:"towing", fr:"Dépannage & remorquage", en:"Towing & roadside assistance"},
        {id:"car-installations", fr:"Installation audio, éclairage & accessoires", en:"Car audio, lights & accessories fitting"},
        {id:"car-wash", fr:"Lavage & detailing", en:"Car wash & detailing"},
        {id:"vehicle-import", fr:"Import / export de véhicules", en:"Vehicle import & export"},
        {id:"dealer-account", fr:"Compte concessionnaire", en:"Dealer account"}
      ]}
    ]
  },
  scoot:{
    fr:"Motos, scooters & vélos",
    en:"Motorbikes, scooters & bikes",
    groups:[
      {fr:"Acheter & vendre", en:"Buy & sell", items:[
        {id:"scooter-sale", fr:"Scooters", en:"Scooters"},
        {id:"motorbike-sale", fr:"Motos", en:"Motorbikes"},
        {id:"bicycle-sale", fr:"Vélos & vélos électriques", en:"Bicycles & e-bikes"},
        {id:"twowheel-other", fr:"Autre deux-roues", en:"Other two-wheelers"}
      ]},
      {fr:"Pièces & équipements", en:"Parts & equipment", items:[
        {id:"motorbike-parts", fr:"Pièces moto & scooter", en:"Motorbike & scooter parts"},
        {id:"helmets-gear", fr:"Casques & protections", en:"Helmets & riding gear"}
      ]},
      {fr:"Services", en:"Services", items:[
        {id:"scooter-mechanic", fr:"Réparation motos, scooters & vélos", en:"Motorbike, scooter & bike repairs"}
      ]}
    ]
  },
  mode:{
    fr:"Mode",
    en:"Fashion",
    groups:[
      {fr:"Vêtements", en:"Clothing", items:[
        {id:"womens-clothing", fr:"Vêtements femme", en:"Women's clothing"},
        {id:"mens-clothing", fr:"Vêtements homme", en:"Men's clothing"},
        {id:"kids-clothing", fr:"Vêtements enfants & bébé", en:"Kids & baby clothing"}
      ]},
      {fr:"Chaussures & accessoires", en:"Shoes & accessories", items:[
        {id:"shoes", fr:"Chaussures", en:"Shoes"},
        {id:"bags-accessories", fr:"Sacs & accessoires", en:"Bags & accessories"},
        {id:"jewelry-watches", fr:"Bijoux & montres", en:"Jewelry & watches"},
        {id:"fashion-other", fr:"Autre mode", en:"Other fashion"}
      ]}
    ]
  },
  meub:{
    fr:"Maison & meubles",
    en:"Home & Furniture",
    groups:[
      {fr:"Meubles", en:"Furniture", items:[
        {id:"sofas-armchairs", fr:"Canapés & fauteuils", en:"Sofas & armchairs"},
        {id:"beds-mattresses", fr:"Lits & matelas", en:"Beds & mattresses"},
        {id:"tables-chairs", fr:"Tables & chaises", en:"Tables & chairs"},
        {id:"storage-wardrobes", fr:"Rangements & armoires", en:"Storage & wardrobes"}
      ]},
      {fr:"Maison", en:"Home", items:[
        {id:"decor-lighting", fr:"Déco & luminaires", en:"Decor & lighting"},
        {id:"kitchen-tableware", fr:"Cuisine & vaisselle", en:"Kitchen & tableware"},
        {id:"garden-outdoor", fr:"Jardin & extérieur", en:"Garden & outdoor"},
        {id:"baby-kids-gear", fr:"Puériculture & chambre d'enfant", en:"Baby & kids gear"},
        {id:"home-other", fr:"Autre maison", en:"Other home items"}
      ]}
    ]
  },
  menag:{
    fr:"Électroménager",
    en:"Household equipment",
    groups:[
      {fr:"Gros électroménager", en:"Large household equipment", items:[
        {id:"fridges-freezers", fr:"Frigos & congélateurs", en:"Fridges & freezers"},
        {id:"washers-dryers", fr:"Lave-linge & sèche-linge", en:"Washers & dryers"},
        {id:"cookers-ovens", fr:"Cuisinières & fours", en:"Cookers & ovens"},
        {id:"air-conditioning", fr:"Climatiseurs & ventilateurs", en:"Air conditioners & fans"}
      ]},
      {fr:"Petit électroménager", en:"Small household equipment", items:[
        {id:"small-kitchen-appliances", fr:"Petit électroménager cuisine", en:"Small kitchen equipment"},
        {id:"appliances-other", fr:"Autre électroménager", en:"Other household equipment"}
      ]}
    ]
  },
  lois:{
    fr:"Loisirs",
    en:"Leisure",
    groups:[
      {fr:"Sport & plein air", en:"Sports & outdoors", items:[
        {id:"sports-fitness", fr:"Sport & fitness", en:"Sports & fitness"},
        {id:"water-beach", fr:"Surf, paddle & plage", en:"Surf, paddle & beach gear"},
        {id:"fishing", fr:"Pêche", en:"Fishing"},
        {id:"camping-outdoor", fr:"Camping & randonnée", en:"Camping & hiking"}
      ]},
      {fr:"Culture & jeux", en:"Culture & games", items:[
        {id:"musical-instruments", fr:"Instruments de musique", en:"Musical instruments"},
        {id:"books-films", fr:"Livres, films & musique", en:"Books, films & music"},
        {id:"toys-games", fr:"Jouets & jeux", en:"Toys & games"},
        {id:"collectibles", fr:"Objets de collection", en:"Collectibles"},
        {id:"leisure-other", fr:"Autres loisirs", en:"Other leisure"}
      ]}
    ]
  },
  billet:{
    fr:"Billetterie",
    en:"Tickets",
    groups:[
      {fr:"Billets", en:"Tickets", items:[
        {id:"concerts-shows", fr:"Concerts & spectacles", en:"Concerts & shows"},
        {id:"parties-events", fr:"Soirées & événements", en:"Parties & events"},
        {id:"sports-tickets", fr:"Billets sport", en:"Sports tickets"},
        {id:"ferry-travel-tickets", fr:"Ferry & voyages", en:"Ferry & travel"},
        {id:"tickets-other", fr:"Autres billets", en:"Other tickets"}
      ]}
    ]
  },
  pro:{
    fr:"Matériel pro",
    en:"Business gear",
    groups:[
      {fr:"Équipement", en:"Equipment", items:[
        {id:"restaurant-equipment", fr:"Équipement restaurant & snack", en:"Restaurant & catering equipment"},
        {id:"office-equipment", fr:"Mobilier & matériel de bureau", en:"Office furniture & equipment"},
        {id:"tools-machinery", fr:"Outils & machines", en:"Tools & machinery"},
        {id:"building-materials", fr:"Matériaux de construction", en:"Building materials"},
        {id:"shop-fixtures", fr:"Agencement de boutique", en:"Shop fixtures"},
        {id:"pro-other", fr:"Autre matériel pro", en:"Other business gear"}
      ]}
    ]
  },
  bat:{
    fr:"Bateaux & nautisme",
    en:"Boats & marine",
    groups:[
      {fr:"Vente", en:"For sale", items:[
        {id:"boat-sale", fr:"Bateaux", en:"Boats"},
        {id:"jet-ski-sale", fr:"Jet skis", en:"Jet skis"},
        {id:"marine-trailer", fr:"Remorques bateau", en:"Boat trailers"}
      ]},
      {fr:"Pièces & services", en:"Parts & services", items:[
        {id:"marine-parts", fr:"Pièces nautiques", en:"Marine parts"},
        {id:"boat-other", fr:"Kayaks, annexes & autres", en:"Kayaks, dinghies & other"},
        {id:"marine-service", fr:"Entretien nautique", en:"Marine service"},
        {id:"boat-rental", fr:"Location de bateau", en:"Boat rental"}
      ]}
    ]
  },
  elec:{
    fr:"Électronique",
    en:"Electronics",
    groups:[
      {fr:"Téléphones & ordinateurs", en:"Phones & computers", items:[
        {id:"phones", fr:"Téléphones", en:"Phones"},
        {id:"laptops", fr:"Ordinateurs portables", en:"Laptops"},
        {id:"tablets", fr:"Tablettes", en:"Tablets"},
        {id:"desktop-computers", fr:"Ordinateurs fixes", en:"Desktop computers"},
        {id:"printers-network", fr:"Imprimantes & réseau", en:"Printers & networking"}
      ]},
      {fr:"Maison & image", en:"Home & video", items:[
        {id:"tv-audio", fr:"TV, audio & vidéo", en:"TV, audio and video"},
        {id:"cameras", fr:"Photo & caméras", en:"Cameras"},
        {id:"smartwatches", fr:"Montres connectées", en:"Smartwatches"}
      ]},
      {fr:"Accessoires & services", en:"Accessories & services", items:[
        {id:"electronics-accessories", fr:"Accessoires électroniques", en:"Electronics accessories"},
        {id:"electronics-other", fr:"Autre électronique", en:"Other electronics"},
        {id:"repairs", fr:"Réparation électronique", en:"Electronics repair"}
      ]}
    ]
  },
  job:{
    fr:"Emploi",
    en:"Jobs",
    groups:[
      {fr:"Offres par secteur", en:"Jobs by industry", items:[
        {id:"hospitality", fr:"Hôtellerie & restauration", en:"Hospitality and restaurants"},
        {id:"sales", fr:"Vente & commerce", en:"Sales and retail"},
        {id:"construction", fr:"BTP & maintenance", en:"Construction and maintenance"},
        {id:"office-admin", fr:"Bureau & administration", en:"Office and admin"},
        {id:"health-care-jobs", fr:"Santé & aide à la personne", en:"Health & care"},
        {id:"driver-delivery-jobs", fr:"Chauffeur & livraison", en:"Driving & delivery"},
        {id:"security-jobs", fr:"Sécurité", en:"Security"},
        {id:"education-jobs", fr:"Enseignement", en:"Education"},
        {id:"job-other", fr:"Autre secteur", en:"Other industry"}
      ]},
      {fr:"Candidats", en:"Job seekers", items:[
        {id:"looking-work", fr:"Je cherche du travail", en:"I'm looking for work"},
        {id:"cv", fr:"Publier un CV", en:"Post a resume"}
      ]},
      {fr:"Services emploi", en:"Job services", items:[
        {id:"paid-job-post", fr:"Offre d'emploi entreprise", en:"Paid job post"},
        {id:"internship", fr:"Stages", en:"Internships"},
        {id:"training", fr:"Formations", en:"Training"}
      ]}
    ]
  },
  food:{
    fr:"Alimentation & Boissons",
    en:"Food & Drinks",
    groups:[
      {fr:"À manger", en:"Food", items:[
        {id:"prepared-food", fr:"Plats préparés", en:"Prepared meals"},
        {id:"fresh-produce", fr:"Produits frais", en:"Fresh produce"},
        {id:"bakery", fr:"Boulangerie & pâtisserie", en:"Bakery & pastries"}
      ]},
      {fr:"Boissons & épicerie", en:"Drinks & groceries", items:[
        {id:"drinks", fr:"Boissons", en:"Drinks"},
        {id:"groceries", fr:"Épicerie", en:"Groceries"},
        {id:"food-other", fr:"Autre alimentation", en:"Other food & drinks"}
      ]},
      {fr:"Services", en:"Services", items:[
        {id:"catering", fr:"Traiteur & événements", en:"Catering & events"}
      ]}
    ]
  },
  gaming:{
    fr:"Gaming",
    en:"Gaming",
    groups:[
      {fr:"Consoles & jeux", en:"Consoles & games", items:[
        {id:"playstation", fr:"PlayStation", en:"PlayStation"},
        {id:"xbox", fr:"Xbox", en:"Xbox"},
        {id:"nintendo", fr:"Nintendo", en:"Nintendo"},
        {id:"pc-gaming", fr:"PC gaming", en:"PC gaming"}
      ]},
      {fr:"Accessoires", en:"Accessories", items:[
        {id:"controllers", fr:"Manettes", en:"Controllers"},
        {id:"gaming-headsets", fr:"Casques gaming", en:"Gaming headsets"},
        {id:"video-games", fr:"Jeux vidéo", en:"Video games"},
        {id:"gaming-other", fr:"Autre gaming", en:"Other gaming"}
      ]}
    ]
  },
  pets:{
    fr:"Animaux",
    en:"Pets",
    groups:[
      {fr:"Animaux & accessoires", en:"Pets & supplies", items:[
        {id:"dogs", fr:"Chiens", en:"Dogs"},
        {id:"cats", fr:"Chats", en:"Cats"},
        {id:"birds-fish", fr:"Oiseaux & poissons", en:"Birds & fish"},
        {id:"other-animals", fr:"Autres animaux", en:"Other animals"},
        {id:"pet-supplies", fr:"Accessoires animaux", en:"Pet supplies"},
        {id:"pet-services", fr:"Garde & services animaux", en:"Pet sitting and services"}
      ]}
    ]
  },
  beauty:{
    fr:"Beauté",
    en:"Beauty",
    groups:[
      {fr:"Services beauté", en:"Beauty services", items:[
        {id:"hairdresser", fr:"Coiffure", en:"Hairdresser"},
        {id:"nails", fr:"Ongles", en:"Nails"},
        {id:"makeup", fr:"Maquillage", en:"Makeup"},
        {id:"barber", fr:"Barbier", en:"Barber"},
        {id:"massage", fr:"Massage", en:"Massage"},
        {id:"lashes-brows", fr:"Cils & sourcils", en:"Lashes & brows"},
        {id:"beauty-other", fr:"Autre service beauté", en:"Other beauty service"}
      ]},
      {fr:"Produits", en:"Products", items:[
        {id:"beauty-products", fr:"Produits beauté", en:"Beauty products"}
      ]}
    ]
  },
  serv:{
    fr:"Services",
    en:"Services",
    groups:[
      {fr:"Maison & entretien", en:"Home maintenance", items:[
        {id:"cleaning", fr:"Ménage / nettoyage", en:"Cleaning"},
        {id:"plumber", fr:"Plombier", en:"Plumber"},
        {id:"electrician", fr:"Électricien", en:"Electrician"},
        {id:"gardening", fr:"Jardinage", en:"Gardening"}
      ]},
      {fr:"Auto & bâtiment", en:"Auto and construction", items:[
        {id:"mechanic-service", fr:"Mécanicien", en:"Mechanic"},
        {id:"construction-service", fr:"Construction", en:"Construction"},
        {id:"moving-service", fr:"Déménagement", en:"Moving"},
        {id:"transport-service", fr:"Transport", en:"Transport"}
      ]},
      {fr:"Créatif & digital", en:"Creative and digital", items:[
        {id:"photographer", fr:"Photographe", en:"Photographer"},
        {id:"web-it", fr:"Web / IT", en:"Web / IT"},
        {id:"painter", fr:"Peinture", en:"Painting"},
        {id:"carpenter", fr:"Menuiserie", en:"Carpentry"},
        {id:"ac-repair", fr:"Climatisation & frigoriste", en:"AC & refrigeration repair"},
        {id:"childcare", fr:"Garde d'enfants", en:"Childcare"},
        {id:"tutoring", fr:"Cours & soutien scolaire", en:"Lessons & tutoring"},
        {id:"events-dj", fr:"Événements & DJ", en:"Events & DJ"},
        {id:"pool-service", fr:"Entretien de piscine", en:"Pool maintenance"},
        {id:"pest-control", fr:"Désinsectisation & dératisation", en:"Pest control"},
        {id:"security-service", fr:"Sécurité & gardiennage", en:"Security & guarding"},
        {id:"laundry-tailoring", fr:"Pressing & couture", en:"Laundry & tailoring"},
        {id:"service-other", fr:"Autre service", en:"Other service"}
      ]},
      {fr:"Visibilité Pro", en:"Pro visibility", items:[
        {id:"verified-pro", fr:"Verified Pro", en:"Verified Pro"},
        {id:"top-service", fr:"Top Service Provider", en:"Top Service Provider"}
      ]}
    ]
  }
};

const SERVICE_SUBCATS = new Set([
  "mechanic","dealer-account","scooter-mechanic","marine-service","repairs",
  "catering","pet-services","hairdresser","nails","makeup","barber",
  "loan","news","developers",
  "massage","lashes-brows","beauty-other","car-wash","boat-rental",
  "car-installations","vehicle-import","auto-body-repair","towing"
]);

// Services sold by rental businesses: no car details and no daily rate.
const RENTAL_SERVICE_SUBS = new Set(["rental-concierge","rental-tour"]);
function postFieldProfile(cat, sub){
  if(cat === "locvoit") return {photos:true, photosRequired:true, price:true, priceRequired:false, // optional (owner, 2026-12-21)
    condition:false, delivery:true, meetup:true, negotiable:false, urgent:false, safeMeet:false, vehicle:!RENTAL_SERVICE_SUBS.has(sub)};
  if(cat === "dining") return {photos:true, photosRequired:true, price:false, priceRequired:false,
    condition:false, delivery:false, meetup:false, negotiable:false, urgent:false, safeMeet:false, vehicle:false};
  const profile = basePostFieldProfile(cat, sub);
  // Keep pricing available for goods and optional for services.
  return {...profile, negotiable:false};
}

function basePostFieldProfile(cat, sub){
  const serviceListing = ["serv","job","tourism","transport"].includes(cat) || SERVICE_SUBCATS.has(sub);
  if(serviceListing){
    // A job offer or a service can be posted without a photo or a price.
    return {photos:true, photosRequired:false, price:true, priceRequired:false, condition:false, delivery:true,
      meetup:true, negotiable:false, urgent:false, safeMeet:false, vehicle:false};
  }
  if(cat === "beauty" && sub !== "beauty-products"){
    return {photos:true, photosRequired:true, price:true, condition:false, delivery:true,
      meetup:true, negotiable:true, urgent:false, safeMeet:false, vehicle:false};
  }
  if(cat === "immo"){
    return {photos:true, photosRequired:true, price:true, condition:false, delivery:false,
      meetup:false, negotiable:true, urgent:false, safeMeet:true, vehicle:false};
  }
  const condition = !["food","billet"].includes(cat) && !(cat === "pets" && ["dogs","cats","birds-fish","other-animals"].includes(sub));
  // Food & Drinks (bakeries, prepared meals, catering...): prices change by order, so the price is optional
  // and the seller can tick "Price on request" (owner, 2026-12-03).
  return {photos:true, photosRequired:true, price:true, priceRequired:cat === "food" ? false : undefined, condition, delivery:true,
    meetup:true, negotiable:true, urgent:true, safeMeet:cat !== "food", vehicle:usesVehicleFields(cat, sub)};
}

function usesVehicleFields(cat, sub){
  if(cat === "locvoit") return !RENTAL_SERVICE_SUBS.has(sub);
  return new Set(["car-sale","motorbike-sale","scooter-sale","truck-sale","dealer-inventory","boat-sale","jet-ski-sale"]).has(sub);
}

const I18N = {
  fr:{searchPh:"Que cherchez-vous ?",searchBtn:"Rechercher",postAd:"Publier une annonce",postShort:"Publier",favoris:"Favoris",messages:"Messages",
  searchAlertsLabel:"Mes alertes de recherche · préférences email",
  notifSubtitle:"Messages et nouveautés",notifPreferences:"Vos préférences",notifDevice:"Sur cet appareil",notifPushHint:"Soyez prévenu des nouveaux messages.",notifClose:"Fermer les notifications",notifEmptyTitle:"Vous êtes à jour",notifEmptyBody:"Vos nouveaux messages et les mises à jour de vos annonces apparaîtront ici.",notifSearchTitle:"Alertes de recherche",notifSearchHint:"Les annonces qui vous intéressent, par email.",notifFollowTitle:"Vendeurs suivis",notifFollowHint:"Leurs nouvelles annonces, sur votre téléphone.",
  socialGoogle:"Continuer avec Google",socialApple:"Continuer avec Apple",socialOr:"ou",
  inboxPick:"Choisissez une conversation pour répondre.",inboxSend:"Envoyer",inboxViewListing:"Voir l'annonce",inboxWrite:"Écrivez votre réponse…",
  notifLabel:"Alertes",notifTitle:"Notifications",notifClear:"Tout effacer",pushDefault:"Recevoir les alertes sur cet appareil",pushLogin:"Connectez-vous pour activer les alertes.",pushOn:"Alertes activées sur cet appareil.",pushReady:"Alertes prêtes. Appuyez sur Activer.",pushDenied:"Alertes bloquées dans le navigateur.",pushUnsupported:"Alertes non disponibles sur ce navigateur.",pushEnable:"Activer",pushDisable:"Désactiver",
      pricingLabel:"Tarifs",loginLabel:"Se connecter",pricingKicker:"Gratuit pour vendre, payant pour les pros",pricingTitle:"Tarifs",pricingIntro:"Créer un compte est gratuit. Publier et vendre vos objets personnels est gratuit. Les plans payants sont des abonnements pour les pros qui veulent plus de visibilité.",pricingPlansTitle:"Types de compte",pricingFreeNote:"Personal Free permet de publier gratuitement vos annonces personnelles. Les abonnements Pro ajoutent des outils business, des boosts et plus de visibilité.",authFreeTitle:"Créer un compte gratuit",authFreeText:"Publier une annonce personnelle reste gratuit. Les options Pro sont séparées dans Tarifs.",authBadge:"Gratuit",createKicker:"Nouveau compte",loginKicker:"Connexion rapide",otpSentText:"Nous avons envoyé un code à votre email. Entrez-le ci-dessous pour activer votre compte et vous connecter.",otpCodeLabel:"Code de confirmation",otpConfirm:"Confirmer le code",otpResend:"Renvoyer le code",otpChangeEmail:"Utiliser un autre email",otpInvalid:"Code invalide ou expiré.",otpConfirmed:"Compte confirmé - bienvenue.",otpResent:"Nouveau code envoyé.",freeCreateAccount:"Créer un compte est gratuit.",freePostListing:"Publier quelque chose à vendre est gratuit.",freePersonalSelling:"Vendre vos objets personnels est gratuit.",loginWithEmail:"ou connectez-vous avec email",
      filters:"Filtres",filtersHint:"Trouvez plus vite l'annonce qui vous convient.",price:"Prix",side:"Côté de l'île",condition:"État",subcategoryLabel:"Sous-catégorie",allSubcategories:"Toutes les sous-catégories",sellerTypeLabel:"Type de vendeur",availabilityLabel:"Disponibilité",handoverFilterLabel:"Remise du produit",moreCriteria:"Autres critères",allSellers:"Tous les vendeurs",individualSeller:"Particuliers",professionalSeller:"Professionnels",allStatuses:"Tous les statuts",availableOnly:"Disponible maintenant",reservedOnly:"Réservé",soldOnly:"Vendu",allHandovers:"Tous les modes",urgentOnly:"Ventes urgentes",negotiableOnly:"Prix négociables",deliveryOnly:"Livraison disponible",resetFilters:"Tout effacer",activeFilters:n=>`${n} actif${n>1?"s":""}`,showResults:n=>`Voir ${n} annonce${n===1?"":"s"}`,filterSearch:"Rechercher",
      allIsland:"Toute l'île",browseLabel:"Parcourir",listingLabel:"Annonce",titleLabel:"Titre",titlePh:"Ex: Scooter 125 en bon état",categoryLabel:"Catégorie",areaLabel:"Zone",currencyLabel:"Devise",photosLabel:"Photos",uploadPhotos:"Ajouter des photos",photosHelp:"Ajoutez jusqu'à 8 photos réelles de l'objet (20 avec un compte Pro). La première photo sera utilisée comme image principale.",postKindWanted:"C'est une demande (je recherche…)",photoQualityNote:"Prenez des photos nettes et bien éclairées de l'objet réel : les photos floues, sombres ou illisibles ne peuvent pas être publiées.",deliveryLabel:"Remise",pickupOnly:"Retrait uniquement",deliveryPossible:"Livraison possible",meetupPossible:"Rendez-vous possible",meetupLabel:"Lieu préféré",publicMeetup:"Lieu public",sellerPlace:"Chez le vendeur",buyerPlace:"Chez l'acheteur",negotiableLabel:"Prix négociable",urgentSaleLabel:"Vente urgente",safeMeetLabel:"Rendez-vous sécurisé",photoRequired:"Ajoutez au moins une photo réelle pour publier.",tooManyPhotos:"Maximum 8 photos par annonce, 20 avec un compte Pro.",sideLabel:"Côté",descLabel:"Description",descPh:"Ex : iPhone 13 en très bon état, batterie 89 %, vendu avec sa coque et son chargeur. Remise en main propre à Marigot.",descHelp:"Au moins une phrase complète : état, caractéristiques, ce qui est inclus et comment le récupérer.",postSubmit:"Publier maintenant",sellerPhoneLabel:"Téléphone du vendeur (facultatif)",sellerPhonePh:"Ex. +590 690 12 34 56",sellerPhoneHelp:"Ce numéro sera visible par les acheteurs sur cette annonce.",sellerPhoneContact:"Téléphone",cancelLabel:"Annuler",sellerPro:"Vendeur pro",sellerLocal:"Vendeur local",quickMessage:"Chat avec le vendeur",chatOnline:"Réponse instantanée",chatPlaceholder:"Écrivez votre message au vendeur",chatSend:"Envoyer",chatLimitNotice:"Gratuit : 5 messages maximum par annonce.",freeMessageLimit:"Vous avez envoyé les 5 messages gratuits autorisés pour cette annonce. Passez à Pro pour continuer.",sellerTyping:"Le vendeur répond...",instantReply:"Oui, c'est disponible. On peut s'organiser ici dans le chat.",loginToChat:"Connectez-vous pour envoyer un message au vendeur.",shareLabel:"Partager",shareTitle:"Partager cette annonce",shareHelp:"Copiez le lien ou envoyez-le directement pour que quelqu'un ouvre cette annonce.",copyLink:"Copier le lien",linkCopied:"Lien copié",shareText:"Regarde cette annonce sur Buy Sell Trade Sxm",shareFailed:"Impossible de partager. Le lien a été copié.",reportLabel:"Signaler",reportTitle:"Signaler cette annonce",reportHelp:"Choisissez une raison. Un modérateur examinera votre signalement.",reportReasonLabel:"Raison",reportReasonSpam:"Spam ou arnaque",reportReasonInapp:"Contenu inapproprié",reportReasonProhibited:"Objet interdit (armes, drogues, contrefaçon)",reportReasonDuplicate:"Doublon",reportReasonOther:"Autre",reportNotesLabel:"Détails (facultatif)",reportNotesPh:"Expliquez brièvement le problème",reportSubmit:"Envoyer le signalement",reportSent:"Signalement envoyé. Merci.",reportFailed:"Impossible d'envoyer le signalement. Réessayez.",reportLoginRequired:"Connectez-vous pour signaler cette annonce.",savedLabel:"Enregistré",saveLabel:"Enregistrer",removedToast:"Retiré",savedToast:"Enregistré",messageReady:"Message envoyé",listingPublished:"Annonce publiée",defaultMessage:"Bonjour, votre annonce est-elle toujours disponible ?",subcatHint:"Affinez sans perdre le fil.",footerMarket:"Marketplace",footerTrust:"Confiance & sécurité",footerLang:"Français et anglais",profileLabel:"Profil",profileTitle:"Mon profil",profileRequired:"Connectez-vous pour voir votre profil.",memberSince:"Membre depuis",verifiedEmail:"Email vérifié",trustedMember:"Membre de confiance",fastReply:"Réponse rapide",profileListings:"Mes annonces",profileNoListings:"Vous n'avez pas encore publié d'annonce.",activeListings:"Annonces",savedItems:"Favoris",conversations:"Messages",ratingLabel:"Note",editProfile:"Modifier le profil",logoutLabel:"Se déconnecter",deleteAccountLabel:"Supprimer mon compte",boostPageTitle:"Boost & Pro",boostKicker:"Visibilité payante",boostHeroTitle:"Faites voir vos annonces aux bons acheteurs",boostHeroText:"Les annonces classiques restent gratuites pour les particuliers. Les boosts et comptes Pro sont des options payantes pour vendre plus vite, afficher plus d'annonces et obtenir plus de contacts.",boostFreeTitle:"Annonce gratuite",boostFreeText:"Pour vendre un objet occasionnellement: photos, prix, quartier, chat avec l'acheteur et partage du lien.",boostPaidTitle:"Boost payant",boostPaidText:"Le vendeur choisit une annonce, sélectionne une durée de mise en avant, paie, puis l'annonce reçoit le badge Sponsorisé et apparaît plus haut sur la page.",boostProTitle:"Compte Pro business",boostProText:"Pour les commerces: page business, badge Pro, plus d'annonces, statistiques, messages centralisés et options de visibilité régulières.",boostStepsTitle:"Comment ça marche",boostStep1:"Choisir l'annonce à promouvoir.",boostStep2:"Choisir la durée: 3, 7 ou 14 jours.",boostStep3:"Payer avant l'activation.",boostStep4:"Suivre les vues, favoris et messages.",boostPaymentTitle:"Paiement requis",boostPaymentText:"Aucune annonce n'est mise en avant sans paiement confirmé. Les prix seront ajoutés avant le lancement officiel.",boostTrustTitle:"Confiance vendeur",boostTrustText:"Après une discussion ou une vente, les acheteurs pourront noter le vendeur. Les profils sérieux seront plus rassurants pour les prochains acheteurs.",boostPriceSoon:"Prix à définir",boostPriceText:"On peut déjà construire le parcours paiement avec des prix temporaires masqués, puis brancher Stripe quand les tarifs sont validés.",accountTitle:"Compte requis",newAccountTitle:"Nouveau sur Buy Sell Trade Sxm",newAccountHelp:"Créez un compte particulier ou professionnel pour publier, gérer vos messages et protéger la communauté.",loginTitle:"J'ai déjà un compte",loginHelp:"Connectez-vous pour reprendre vos annonces, vos favoris et vos conversations.",passwordLabel:"Mot de passe",confirmPasswordLabel:"Confirmer le mot de passe",accountTypeLabel:"Type de compte",personalAccount:"Particulier",businessAccount:"Professionnel",businessNameLabel:"Nom du commerce",passwordMismatch:"Les mots de passe ne correspondent pas.",emailExists:"Un compte existe déjà avec cet email.",invalidLogin:"Email ou mot de passe incorrect.",loginSubmit:"Se connecter",loginToast:"Connexion réussie",accountName:"Nom",accountEmail:"Email",accountHelp:"Un compte est obligatoire pour publier une annonce, contacter un vendeur et protéger la communauté.",accountSubmit:"Créer mon compte",comingSoon:"Bientôt disponible",storeDownload:"Télécharger sur",storeAppStore:"Télécharger sur l’",safetyBanner:"Objets illégaux interdits: armes, drogues, contrefaçons et articles dangereux. Toute violation peut entraîner un bannissement définitif.",illegalPolicy:"Les objets illégaux, armes, drogues, contrefaçons, produits volés et articles dangereux sont strictement interdits. Les comptes en infraction peuvent être supprimés et bannis définitivement.",
      saveSearch:"Enregistrer cette recherche",featured:"À la une sur l'île",sortBy:"Trier par",
      footNote:"Petites annonces locales pour Saint-Martin et Sint Maarten.",frSide:"Côté français",nlSide:"Côté Sint Maarten",
      sort_recent:"Plus récentes",sort_pxup:"Prix croissant",sort_pxdn:"Prix décroissant",sort_near:"Au plus près",
      results:n=>`${n.toLocaleString('fr-FR')} annonce${n===1?"":"s"}`,onIsland:"sur toute l'île",
      ago_h:n=>`il y a ${n} h`,ago_d:n=>`il y a ${n} j`,reserved:"Réservé",sold:"Vendu",urgent:"Urgent",
      priceIn:c=>c==='eur'?"en euros (€)":"en dollars ($)",noneT:"Rien sur la planche",noneB:"Élargis la zone ou le prix pour voir plus d'annonces.",
      heroH:"Saint-Martin & Sint Maarten. Pas de frontière. Une seule place de marché.",
      heroP:"Publiez en euros ou en dollars, discutez avec un voisin, retrouvez-vous à Marigot ou Philipsburg. Les deux côtés sur le même tableau.",
      prop1:"Deux côtés, un tableau",prop2:"Prix en € et en $",prop3:"Français et anglais",
      howH:"Trois gestes, et c'est sur le tableau de l'île",
      howL:"Créez un compte, publiez en quelques minutes, recevez un message ce soir.",
      s1h:"Photographiez et publiez",s1p:"Des photos, un prix en € ou en $, votre zone: Marigot, Philipsburg, Grand Case, où que vous soyez sur l'île.",
      s2h:"Discutez, sans appeler",s2p:"Les acheteurs vous écrivent dans l'app. Votre numéro reste privé jusqu'à ce que vous décidiez de le partager.",
      s3h:"Retrouvez-vous et vendez",s3p:"Un lieu, la main à la main, marqué vendu.",
      t1h:"Deux territoires, une app",t1p:"Français et anglais, avec le prix dans la devise de votre côté de l'île.",
      t2h:"Messagerie intégrée",t2p:"Posez une question, négociez, organisez le retrait sans donner votre numéro.",
      t3h:"Signaler et bloquer",t3p:"Chaque annonce et chaque profil peut être signalé. Une petite île tourne à la confiance.",
      t4h:"Trié par zone",t4p:"Parcourez Marigot séparément de Simpson Bay, ou toute l'île d'un seul coup d'œil.",
      getH:"Publiez votre première annonce aujourd'hui",getP:"C'est gratuit, c'est local, et votre voisin cherche sans doute déjà ce que vous vendez.",leaderAdTitle:"Assistance digitale pour votre business",leaderAdText:"Un emplacement premium pour les services, boutiques et offres locales qui veulent être vus sur toute l'île.",leaderAdCta:"En savoir plus",sponsoredTitle:"Boostez votre annonce",sponsoredText:"Option payante: mettez votre annonce en avant sur la page d'accueil pour toucher plus d'acheteurs à Saint-Martin et Sint Maarten.",sponsoredCta:"Mettre en avant",adLabel:"Pub",mobileAdTop:"Espace AdMob mobile",mobileAdFeed:"Annonce sponsorisée dans le fil",mobileAdBottom:"Annonce mobile sponsorisée",
      dlOn:"Télécharger sur",getOn:"Disponible sur"},
  en:{searchPh:"What are you looking for?",searchBtn:"Search",postAd:"Post an ad",postShort:"Post",favoris:"Saved",messages:"Messages",
  searchAlertsLabel:"My search alerts · email preferences",
  notifSubtitle:"Messages & updates",notifPreferences:"Your preferences",notifDevice:"On this device",notifPushHint:"Get notified about new messages.",notifClose:"Close notifications",notifEmptyTitle:"You're all caught up",notifEmptyBody:"New messages and updates about your listings will appear here.",notifSearchTitle:"Search alerts",notifSearchHint:"New finds, chosen by you. By email.",notifFollowTitle:"Followed sellers",notifFollowHint:"Their new listings, on your phone.",
  socialGoogle:"Continue with Google",socialApple:"Continue with Apple",socialOr:"or",
  inboxPick:"Pick a conversation to reply.",inboxSend:"Send",inboxViewListing:"View listing",inboxWrite:"Write your reply…",
  notifLabel:"Alerts",notifTitle:"Notifications",notifClear:"Clear all",pushDefault:"Receive alerts on this device",pushLogin:"Log in to turn on alerts.",pushOn:"Alerts are on for this device.",pushReady:"Alerts are ready. Tap Enable.",pushDenied:"Alerts are blocked in the browser.",pushUnsupported:"Alerts are not available in this browser.",pushEnable:"Enable",pushDisable:"Turn off",
      pricingLabel:"Pricing",loginLabel:"Login",pricingKicker:"Free to sell, paid for pros",pricingTitle:"Pricing",pricingIntro:"Creating an account is free. Posting and selling your personal items is free. Paid plans are subscriptions for pros who want more visibility.",pricingPlansTitle:"Account types",pricingFreeNote:"Personal Free lets you publish personal listings for free. Pro subscriptions add business tools, boosts, and more visibility.",authFreeTitle:"Create a free account",authFreeText:"Posting a personal listing stays free. Pro options live separately in Pricing.",authBadge:"Free",createKicker:"New account",loginKicker:"Fast login",otpSentText:"We sent a 6-digit verification code. Enter it below to activate your account and sign in.",otpCodeLabel:"Confirmation code",otpConfirm:"Confirm code",otpResend:"Resend code",otpChangeEmail:"Use a different email",otpInvalid:"Invalid or expired code.",otpConfirmed:"Account confirmed - welcome.",otpResent:"New code sent.",freeCreateAccount:"Creating an account is free.",freePostListing:"Posting something for sale is free.",freePersonalSelling:"Selling your personal items is free.",loginWithEmail:"or log in with email",
      filters:"Filters",filtersHint:"Find the right listing faster.",price:"Price",side:"Side of the island",condition:"Condition",subcategoryLabel:"Subcategory",allSubcategories:"All subcategories",sellerTypeLabel:"Seller type",availabilityLabel:"Availability",handoverFilterLabel:"Item handover",moreCriteria:"More criteria",allSellers:"All sellers",individualSeller:"Individuals",professionalSeller:"Businesses",allStatuses:"All statuses",availableOnly:"Available now",reservedOnly:"Reserved",soldOnly:"Sold",allHandovers:"All handover options",urgentOnly:"Urgent listings",negotiableOnly:"Negotiable prices",deliveryOnly:"Delivery available",resetFilters:"Clear all",activeFilters:n=>`${n} active`,showResults:n=>`Show ${n} listing${n!==1?"s":""}`,filterSearch:"Search",
      allIsland:"Whole island",browseLabel:"Browse",listingLabel:"Listing",titleLabel:"Title",titlePh:"Ex: 125cc scooter in good condition",categoryLabel:"Category",areaLabel:"Area",currencyLabel:"Currency",photosLabel:"Photos",uploadPhotos:"Add photos",photosHelp:"Add up to 8 real photos of the item (20 with a Pro account). The first photo becomes the main listing image.",postKindWanted:"This is a request (I'm looking for…)",photoQualityNote:"Take clear, well-lit photos of the real item: blurry, dark or unreadable photos cannot be posted.",deliveryLabel:"Handover",pickupOnly:"Pickup only",deliveryPossible:"Delivery possible",meetupPossible:"Meetup possible",meetupLabel:"Preferred place",publicMeetup:"Public place",sellerPlace:"Seller's place",buyerPlace:"Buyer's place",negotiableLabel:"Negotiable price",urgentSaleLabel:"Urgent sale",safeMeetLabel:"Safe meetup",photoRequired:"Add at least one real photo before publishing.",tooManyPhotos:"Maximum 8 photos per listing, 20 with a Pro account.",sideLabel:"Side",descLabel:"Description",descPh:"Ex: iPhone 13 in very good condition, battery 89%, sold with its case and charger. Pickup in Marigot.",descHelp:"At least one full sentence: condition, main features, what is included and how to collect it.",postSubmit:"Publish now",sellerPhoneLabel:"Seller phone number (optional)",sellerPhonePh:"Ex. +1 721 555 1234",sellerPhoneHelp:"This number will be visible to buyers on this listing.",sellerPhoneContact:"Phone",cancelLabel:"Cancel",sellerPro:"Professional seller",sellerLocal:"Local seller",quickMessage:"Chat with seller",chatOnline:"Instant reply",chatPlaceholder:"Write your message to the seller",chatSend:"Send",chatLimitNotice:"Free account: up to 5 messages per listing.",freeMessageLimit:"You have sent the 5 free messages allowed for this listing. Upgrade to Pro to continue.",sellerTyping:"Seller is replying...",instantReply:"Yes, it is available. We can arrange everything here in the chat.",loginToChat:"Log in to message the seller.",shareLabel:"Share",shareTitle:"Share this listing",shareHelp:"Copy the link or send it directly so someone can open this listing.",copyLink:"Copy link",linkCopied:"Link copied",shareText:"Look at this listing on Buy Sell Trade Sxm",shareFailed:"Sharing was not available. The link was copied.",reportLabel:"Report",reportTitle:"Report this listing",reportHelp:"Pick a reason. A moderator will review your report.",reportReasonLabel:"Reason",reportReasonSpam:"Spam or scam",reportReasonInapp:"Inappropriate content",reportReasonProhibited:"Prohibited item (weapons, drugs, counterfeits)",reportReasonDuplicate:"Duplicate",reportReasonOther:"Other",reportNotesLabel:"Details (optional)",reportNotesPh:"Briefly describe the problem",reportSubmit:"Send report",reportSent:"Report sent. Thank you.",reportFailed:"Could not send report. Please try again.",reportLoginRequired:"Log in to report this listing.",savedLabel:"Saved",saveLabel:"Save",removedToast:"Removed",savedToast:"Saved",messageReady:"Message sent",listingPublished:"Listing published",defaultMessage:"Hi, is this listing still available?",subcatHint:"Refine the search without losing your place.",footerMarket:"Marketplace",footerTrust:"Trust & safety",footerLang:"French and English",profileLabel:"Profile",profileTitle:"My profile",profileRequired:"Log in to view your profile.",memberSince:"Member since",verifiedEmail:"Verified email",trustedMember:"Trusted member",fastReply:"Fast reply",profileListings:"My listings",profileNoListings:"You have not posted a listing yet.",activeListings:"Listings",savedItems:"Saved",conversations:"Messages",ratingLabel:"Rating",editProfile:"Edit profile",logoutLabel:"Log out",deleteAccountLabel:"Delete my account",boostPageTitle:"Boost & Pro",boostKicker:"Paid visibility",boostHeroTitle:"Put your listings in front of the right buyers",boostHeroText:"Regular listings stay free for individuals. Boosts and Pro accounts are paid options to sell faster, publish more listings, and get more contacts.",boostFreeTitle:"Free listing",boostFreeText:"For occasional selling: photos, price, area, buyer chat, and shareable listing link.",boostPaidTitle:"Paid boost",boostPaidText:"The seller chooses a listing, selects a promotion duration, pays, then the listing gets a Sponsored badge and appears higher on the page.",boostProTitle:"Pro business account",boostProText:"For local businesses: business page, Pro badge, more listings, analytics, centralized messages, and regular visibility options.",boostStepsTitle:"How it works",boostStep1:"Choose the listing to promote.",boostStep2:"Choose the duration: 3, 7, or 14 days.",boostStep3:"Pay before activation.",boostStep4:"Track views, saves, and messages.",boostPaymentTitle:"Payment required",boostPaymentText:"No listing is featured until payment is confirmed. The price is shown before you pay.",boostTrustTitle:"Seller trust",boostTrustText:"After a chat or sale, buyers can rate the seller. Serious profiles will feel safer for the next buyers.",boostPriceSoon:"Prices shown before payment",boostPriceText:"The selected price is shown before checkout. Your listing is promoted only after Stripe confirms payment.",accountTitle:"Account required",newAccountTitle:"New to Buy Sell Trade Sxm",newAccountHelp:"Create a personal or business account to post, manage messages, and protect the community.",loginTitle:"I already have an account",loginHelp:"Log in to continue with your listings, saved items, and conversations.",passwordLabel:"Password",confirmPasswordLabel:"Confirm password",accountTypeLabel:"Account type",personalAccount:"Personal",businessAccount:"Business",businessNameLabel:"Business name",passwordMismatch:"Passwords do not match.",emailExists:"An account already exists with this email.",invalidLogin:"Incorrect email or password.",loginSubmit:"Log in",loginToast:"Logged in",accountName:"Name",accountEmail:"Email",accountHelp:"An account is required to post a listing, contact a seller, and protect the community.",accountSubmit:"Create my account",comingSoon:"Coming soon",storeDownload:"Get it on",storeAppStore:"Download on the",safetyBanner:"Illegal items are prohibited: weapons, drugs, counterfeit goods, and dangerous items. Violations may result in a permanent ban.",illegalPolicy:"Illegal items, weapons, drugs, counterfeit goods, stolen products, and dangerous items are strictly prohibited. Accounts that break these rules may be removed and permanently banned.",
      saveSearch:"Save this search",featured:"Featured on the island",sortBy:"Sort by",
      footNote:"Local classifieds for Saint-Martin and Sint Maarten.",frSide:"French side",nlSide:"Sint Maarten side",
      sort_recent:"Most recent",sort_pxup:"Price low to high",sort_pxdn:"Price high to low",sort_near:"Nearest",
      results:n=>`${n.toLocaleString('en-US')} listing${n===1?"":"s"}`,onIsland:"across the island",
      ago_h:n=>`${n} h ago`,ago_d:n=>`${n} d ago`,reserved:"Reserved",sold:"Sold",urgent:"Urgent",
      priceIn:c=>c==='eur'?"in euros (€)":"in dollars ($)",noneT:"Nothing on the board",noneB:"Widen the area or price to see more listings.",
      heroH:"St Maarten & St Martin. No border. One marketplace.",
      heroP:"Post in euros or dollars, chat with a neighbour, meet in Marigot or Philipsburg. Both sides on the same board.",
      prop1:"Two sides, one board",prop2:"Prices in € and $",prop3:"French and English",
      howH:"Three steps, and it's on the island's board",
      howL:"Create an account, post in minutes, get a message tonight.",
      s1h:"Snap and post",s1p:"Photos, a price in € or $, your area: Marigot, Philipsburg, Grand Case, wherever you are on the island.",
      s2h:"Chat, don't call",s2p:"Buyers message you in the app. Your number stays yours until you decide to share it.",
      s3h:"Meet and sell",s3p:"Pick a spot, hand it over, mark it sold.",
      t1h:"Two territories, one app",t1p:"French and English, with the price in whichever currency fits your side.",
      t2h:"Messaging built in",t2p:"Ask a question, negotiate, arrange pickup without handing out your number.",
      t3h:"Report and block",t3p:"Every listing and every profile can be flagged. A small island runs on trust.",
      t4h:"Sorted by area",t4p:"Browse Marigot separately from Simpson Bay, or the whole island at once.",
      getH:"Post your first listing today",getP:"It's free, it's local, and your neighbour is probably already looking for what you're selling.",leaderAdTitle:"Digital support for your business",leaderAdText:"A premium spot for local services, shops, and offers that need visibility across the whole island.",leaderAdCta:"Learn more",sponsoredTitle:"Boost your listing",sponsoredText:"Paid option: feature your listing on the home page to reach more buyers across Saint-Martin and Sint Maarten.",sponsoredCta:"Promote my ad",adLabel:"Ad",mobileAdTop:"Mobile AdMob space",mobileAdFeed:"Sponsored in-feed ad",mobileAdBottom:"Sponsored mobile ad",
      dlOn:"Download on the",getOn:"Get it on"}
};

Object.assign(I18N.fr, {
  changePhoto:"Modifier la photo de profil",
  planPersonalTitle:"Particulier",
  planFreeBadge:"Gratuit",
  planPaidBadge:"Payant",
  planFrontBadge:"Mise en avant",
  planPersonalText:"Pour vendre vos propres objets de temps en temps.",
  planPersonal1:"Annonces personnelles",
  planPersonal2:"Chat, favoris et partage de lien",
  planPersonal3:"Signalement et blocage des utilisateurs",
  planStarterTitle:"Pro Starter",
  planStarterText:"Pour un commerce qui commence à vendre régulièrement.",
  planStarter1:"Page business + badge Pro",
  planStarter2:"Plus d'annonces actives",
  planStarter3:"Messages clients regroupés",
  planPlusTitle:"Pro Plus",
  planPlusText:"Pour les pros qui veulent vendre plus et booster leurs produits.",
  planPlus1:"Tout Starter",
  planPlus2:"Boosts mensuels inclus",
  planPlus3:"Statistiques vues, favoris, messages",
  planPremiumTitle:"Premium",
  planPremiumText:"Pour les businesses qui veulent une présence forte sur la page d'accueil.",
  planPremium1:"Tout Pro Plus",
  planPremium2:"Emplacements front page",
  planPremium3:"Priorité dans les annonces sponsorisées",
  planDealerTitle:"Dealer Pro",
  planDealerBadge:"$79/month",
  planDealerText:"Pour concessionnaires auto, motos, scooters, bateaux et jet skis.",
  planDealer1:"Page concessionnaire + logo",
  planDealer2:"Inventaire complet avec annonces prioritaires",
  planDealer3:"WhatsApp, téléphone, site web et statistiques",
  planDealerPrice:"$79/month",
  planPriceSoon:"Prix à définir",
  planLearnMore:"Voir comment fonctionne Boost & Pro",
  planPaymentNote:"Les plans Pro nécessitent un abonnement payé avant activation. Sans paiement confirmé, le compte Pro ne peut pas publier.",
  continueToPayment:"Continuer vers le paiement",
  proPaymentRequired:"Un abonnement Pro payé est obligatoire avant de créer un compte professionnel.",
  proPostBlocked:"Votre abonnement Pro doit être activé par paiement avant de publier comme professionnel.",
  paymentTitle:"Activer l'abonnement Pro",
  paymentKicker:"Paiement obligatoire",
  paymentAmountLabel:"Montant",
  paymentStatusLabel:"Statut",
  paymentWaiting:"En attente de paiement",
  paymentDemoTitle:"Renouvellement automatique",
  paymentDemoText:"Votre abonnement est activé après confirmation du paiement.",
  paymentConfirm:"S'abonner et continuer vers le paiement",
  paymentPlanText:"Votre boutique sera activée après paiement confirmé. Vous pourrez ensuite publier vos produits, recevoir des messages et utiliser les options de visibilité.",
  paymentSuccess:"Paiement confirmé. Votre compte Pro est actif.",
  proDashboardTitle:"Espace Pro",
  proStorefrontTitle:"Vitrine business",
  proStorefrontText:"Votre page business regroupe vos produits, logo, WhatsApp, téléphone, site web, badge Pro et informations de confiance.",
  proProductsTitle:"Produits à vendre",
  proProductsText:"Chaque produit se publie comme une annonce: photos réelles, prix en euro ou dollar, catégorie, quartier et chat direct avec les acheteurs.",
  proVisibilityTitle:"Visibilité",
  proVisibilityText:"Les boosts payants mettent un produit en avant sur la page d'accueil et dans les emplacements sponsorisés après paiement confirmé.",
  proOpenStore:"Voir ma boutique",
  proAddProduct:"Ajouter un produit",
  proBoostProduct:"Booster un produit",
  proActive:"Abonnement actif",
  proInactive:"Paiement requis",
  proPlan:"Plan",
  businessPhoneLabel:"Téléphone",
  businessWhatsappLabel:"WhatsApp",
  businessWebsiteLabel:"Site Internet",
  businessLogoLabel:"Logo URL",
  chatLocation:"Partager un lieu",
  chatPhoto:"Envoyer une photo",
  chatOffer:"Faire une offre",
  chatReport:"Signaler",
  chatBlock:"Bloquer",
  locationDraft:"Bonjour, pouvons-nous nous retrouver dans un lieu public proche de cette zone ?",
  offerDraft:"Bonjour, accepteriez-vous une offre à ",
  photoSent:"Photo ajoutée au chat",
  reportSent:"Merci. Cette annonce sera revue par l'équipe.",
  sellerBlocked:"Vendeur bloqué dans ce prototype.",
  dealerAccountNote:"Dealer Pro est pensé pour les concessionnaires: inventaire complet, logo, WhatsApp, téléphone, site web, statistiques et annonces prioritaires.",
  jobMonetizationNote:"Les CV et recherches d'emploi restent gratuits. Les entreprises pourront payer par offre ou via abonnement employeur.",
  dealerGuideTitle:"Dealer Pro",
  dealerGuideText:"Pour les concessionnaires: logo, page professionnelle, inventaire complet, WhatsApp, téléphone, site web, statistiques et annonces prioritaires.",
  jobsGuideTitle:"Jobs & employeurs",
  jobsGuideText:"Publier un CV ou chercher un emploi reste gratuit. Les entreprises paient par offre ou via abonnement employeur.",
  servicesGuideTitle:"Services vérifiés",
  servicesGuideText:"Cleaning, plomberie, électricité, mécanique, beauté, photo, jardinage, construction, déménagement et Web / IT peuvent obtenir des badges Verified Pro ou Top Service Provider.",
  revenueTitle:"Moteurs de revenus",
  revenue1:"Boosts d'annonces",
  revenue2:"Abonnements Pro",
  revenue3:"AdMob mobile",
  revenue4:"Publicités locales",
  revenue5:"Commission paiement sécurisé",
  revenue6:"Offres dealer, immo et emploi",
  profileVerified:"Profil vérifié",
  phoneVerified:"Téléphone vérifié",
  emailVerifiedShort:"Email vérifié",
  reviewsLabel:"avis",
  salesLabel:"ventes",
  fastResponder:"Répond vite",
  boostPaidText:"Pas besoin de compte Pro: un particulier peut payer un boost pour une seule annonce et la rendre plus visible.",
  boostStep1:"Publiez une annonce ou choisissez une annonce déjà active.",
  boostStep2:"Cliquez sur Booster depuis votre profil ou depuis cette page.",
  boostStep3:"Choisissez 3, 7 ou 14 jours de visibilité.",
  boostStep4:"Payez avant activation, puis suivez les vues, favoris et messages.",
  boostPaymentText:"Aucune annonce n'est mise en avant sans paiement confirmé. Le boost simple fonctionne aussi avec un compte particulier.",
  boostPricingTitle:"Booster une annonce sans compte Pro",
  boostPricingText:"Un vendeur particulier peut payer seulement pour mettre une annonce en avant. Aucun abonnement Pro n'est nécessaire.",
  boost3Title:"Boost 3 jours",
  boost3Price:"$6",
  boost3Text:"Pour une vente rapide ou un objet à petit prix.",
  boost7Title:"Boost 7 jours",
  boost7Price:"$11",
  boost7Text:"Le meilleur choix pour la plupart des annonces.",
  boost14Title:"Boost 14 jours",
  boost14Price:"$20",
  boost14Text:"Pour voitures, bateaux, immobilier ou objets plus chers.",
  boostFlow1:"Publier une annonce",
  boostFlow2:"Choisir Booster",
  boostFlow3:"Sélectionner la durée",
  boostFlow4:"Payer en ligne",
  boostFlow5:"Badge Sponsorisé activé",
  boostReadyTitle:"Prêt à booster une annonce ?",
  boostReadyText:"Utilisez un compte normal, choisissez une annonce active, puis payez uniquement la durée voulue.",
  boostCta:"Booster une annonce",
  boostCardCta:"Boost",
  boostBadge:"Sponsorisé",
  boostCheckoutTitle:"Booster mon annonce",
  boostCheckoutText:"Choisissez une durée. Le boost met votre annonce en avant sans abonnement Pro.",
  boostConfirm:"Acheter le boost",
  boostSuccess:"Boost activé. Votre annonce est maintenant sponsorisée.",
  boostAlreadyActive:"Cette annonce est déjà boostée.",
  boostLoginRequired:"Connectez-vous avec un compte normal pour booster une annonce.",
  boostNoListings:"Publiez d'abord une annonce, puis vous pourrez la booster.",
  boostChooseListing:"Choisissez une de vos annonces actives à booster.",
  vehicleInfoTitle:"Informations véhicule",
  vehicleInfoHelp:"Ajoutez les détails du véhicule: année, motorisation et transmission.",
  vehicleYearLabel:"Année",
  vehicleYearPh:"2020",
  vehicleKmLabel:"Kilométrage",
  vehicleKmPh:"78000",
  vehicleColorLabel:"Couleur",
  vehicleColorPh:"Blanc",
  vehicleFuelLabel:"Motorisation",
  vehicleTransmissionLabel:"Transmission",
  vehicleFuelGas:"Essence",
  vehicleFuelDiesel:"Diesel",
  vehicleFuelHybrid:"Hybride",
  vehicleFuelElectric:"Électrique",
  vehicleFuelOther:"Autre",
  vehicleTransmissionAuto:"Automatique",
  vehicleTransmissionManual:"Manuelle",
  vehicleBodyLabel:"État intérieur / extérieur",
  vehicleBodyPh:"Carrosserie, intérieur, pneus, rayures, entretien visible",
  vehicleMechanicalLabel:"Mécanique & entretien",
  vehicleMechanicalPh:"Moteur, batterie, freins, dernières réparations, carnet d'entretien",
  vehicleDocsLabel:"Papiers & disponibilité",
  vehicleDocsPh:"Carte grise, assurance, contrôle technique, import, essai possible",
  vehicleDetailsTitle:"Détails véhicule",
  vehicleBodyTitle:"Intérieur / extérieur",
  vehicleMechanicalTitle:"Mécanique & entretien",
  vehicleDocsTitle:"Papiers & disponibilité"
});

Object.assign(I18N.en, {
  changePhoto:"Change profile photo",
  planPersonalTitle:"Personal",
  planFreeBadge:"Free",
  planPaidBadge:"Paid",
  planFrontBadge:"Featured",
  planPersonalText:"For selling your own items from time to time.",
  planPersonal1:"Personal listings",
  planPersonal2:"Chat, saved items, and shareable links",
  planPersonal3:"Report and block users",
  planStarterTitle:"Pro Starter",
  planStarterText:"For a business starting to sell regularly.",
  planStarter1:"Business page + Pro badge",
  planStarter2:"More active listings",
  planStarter3:"Customer messages in one place",
  planPlusTitle:"Pro Plus",
  planPlusText:"For pros who want to sell more and boost products.",
  planPlus1:"Everything in Starter",
  planPlus2:"Monthly boosts included",
  planPlus3:"Views, saves, and message stats",
  planPremiumTitle:"Premium",
  planPremiumText:"For businesses that want strong home page visibility.",
  planPremium1:"Everything in Pro Plus",
  planPremium2:"Front page placements",
  planPremium3:"Priority in sponsored listings",
  planDealerTitle:"Dealer Pro",
  planDealerBadge:"$79/month",
  planDealerText:"For car, motorcycle, scooter, boat, and jet ski dealers.",
  planDealer1:"Dealer page + logo",
  planDealer2:"Full inventory with priority listings",
  planDealer3:"WhatsApp, phone, website, and stats",
  planDealerPrice:"$79/month",
  planPriceSoon:"Pricing to define",
  planLearnMore:"See how Boost & Pro works",
  planPaymentNote:"Pro plans require a paid subscription before activation. Without confirmed payment, a Pro account cannot publish.",
  continueToPayment:"Continue to payment",
  proPaymentRequired:"A paid Pro subscription is required before creating a business account.",
  proPostBlocked:"Your Pro subscription must be activated by payment before posting as a business.",
  paymentTitle:"Activate Pro subscription",
  paymentKicker:"Payment required",
  paymentAmountLabel:"Amount",
  paymentStatusLabel:"Status",
  paymentWaiting:"Waiting for payment",
  paymentDemoTitle:"Automatic renewal",
  paymentDemoText:"Your subscription is activated after payment is confirmed.",
  paymentConfirm:"Subscribe and continue to payment",
  paymentPlanText:"Your store will be activated after confirmed payment. Then you can publish products, receive messages, and use visibility options.",
  paymentSuccess:"Payment confirmed. Your Pro account is active.",
  proDashboardTitle:"Pro workspace",
  proStorefrontTitle:"Business storefront",
  proStorefrontText:"Your business page brings together your products, logo, WhatsApp, phone, website, Pro badge, and trust information.",
  proProductsTitle:"Products for sale",
  proProductsText:"Each product is posted like a listing: real photos, euro or dollar price, category, area, and direct buyer chat.",
  proVisibilityTitle:"Visibility",
  proVisibilityText:"Paid boosts feature a product on the home page and sponsored ad spaces after confirmed payment.",
  proOpenStore:"View my store",
  proAddProduct:"Add product",
  proBoostProduct:"Boost product",
  proActive:"Subscription active",
  proInactive:"Payment required",
  proPlan:"Plan",
  businessPhoneLabel:"Phone",
  businessWhatsappLabel:"WhatsApp",
  businessWebsiteLabel:"Website",
  businessLogoLabel:"Logo URL",
  chatLocation:"Share location",
  chatPhoto:"Send photo",
  chatOffer:"Make offer",
  chatReport:"Report",
  chatBlock:"Block",
  locationDraft:"Hi, can we meet in a public place near this area?",
  offerDraft:"Hi, would you accept an offer of ",
  photoSent:"Photo added to chat",
  reportSent:"Thanks. This listing will be reviewed by the team.",
  sellerBlocked:"Seller blocked in this prototype.",
  dealerAccountNote:"Dealer Pro is built for dealers: full inventory, logo, WhatsApp, phone, website, stats, and priority listings.",
  jobMonetizationNote:"Resumes and job search stay free. Companies can pay per job post or use an employer subscription.",
  dealerGuideTitle:"Dealer Pro",
  dealerGuideText:"For dealers: logo, professional page, full inventory, WhatsApp, phone, website, analytics, and priority listings.",
  jobsGuideTitle:"Jobs & employers",
  jobsGuideText:"Posting a resume or looking for work stays free. Companies pay per job post or through an employer subscription.",
  servicesGuideTitle:"Verified services",
  servicesGuideText:"Cleaning, plumbing, electrical, mechanics, beauty, photo, gardening, construction, moving, and Web / IT can earn Verified Pro or Top Service Provider badges.",
  revenueTitle:"Revenue engines",
  revenue1:"Listing boosts",
  revenue2:"Pro subscriptions",
  revenue3:"Mobile AdMob",
  revenue4:"Local business ads",
  revenue5:"Secure payment commission",
  revenue6:"Dealer, property, and job offers",
  profileVerified:"Profile verified",
  phoneVerified:"Phone verified",
  emailVerifiedShort:"Email verified",
  reviewsLabel:"reviews",
  salesLabel:"sales",
  fastResponder:"Fast responder",
  boostPaidText:"No Pro account needed: an individual seller can pay to boost one listing and make it more visible.",
  boostStep1:"Post a listing or choose one that is already active.",
  boostStep2:"Click Boost from your profile or from this page.",
  boostStep3:"Choose 3, 7, or 14 days of visibility.",
  boostStep4:"Pay before activation, then track views, saves, and messages.",
  boostPaymentText:"No listing is featured until payment is confirmed. A simple boost also works with a personal account.",
  boostPricingTitle:"Boost a listing without Pro",
  boostPricingText:"An individual seller can pay only to promote one listing. No Pro subscription is required.",
  boost3Title:"3-day boost",
  boost3Price:"$6",
  boost3Text:"For a quick sale or a lower-priced item.",
  boost7Title:"7-day boost",
  boost7Price:"$11",
  boost7Text:"Best for most listings.",
  boost14Title:"14-day boost",
  boost14Price:"$20",
  boost14Text:"For cars, boats, property, or higher-priced items.",
  boostFlow1:"Post a listing",
  boostFlow2:"Choose Boost",
  boostFlow3:"Select duration",
  boostFlow4:"Pay online",
  boostFlow5:"Sponsored badge active",
  boostReadyTitle:"Ready to boost a listing?",
  boostReadyText:"Use a normal account, choose an active listing, then pay only for the duration you want.",
  boostCta:"Boost a listing",
  boostCardCta:"Boost",
  boostBadge:"Sponsored",
  boostCheckoutTitle:"Boost my ad",
  boostCheckoutText:"Choose a duration. The boost promotes your listing without a Pro subscription.",
  boostConfirm:"Buy boost",
  boostSuccess:"Boost activated. Your listing is now sponsored.",
  boostAlreadyActive:"This listing is already boosted.",
  boostLoginRequired:"Log in with a normal account to boost a listing.",
  boostNoListings:"Post a listing first, then you can boost it.",
  boostChooseListing:"Choose one of your active listings to boost.",
  vehicleInfoTitle:"Vehicle information",
  vehicleInfoHelp:"Add vehicle details: year, engine, and transmission.",
  vehicleYearLabel:"Year",
  vehicleYearPh:"2020",
  vehicleKmLabel:"Mileage",
  vehicleKmPh:"78000",
  vehicleColorLabel:"Color",
  vehicleColorPh:"White",
  vehicleFuelLabel:"Engine",
  vehicleTransmissionLabel:"Transmission",
  vehicleFuelGas:"Gasoline",
  vehicleFuelDiesel:"Diesel",
  vehicleFuelHybrid:"Hybrid",
  vehicleFuelElectric:"Electric",
  vehicleFuelOther:"Other",
  vehicleTransmissionAuto:"Automatic",
  vehicleTransmissionManual:"Manual",
  vehicleBodyLabel:"Interior / exterior condition",
  vehicleBodyPh:"Bodywork, interior, tires, scratches, visible care",
  vehicleMechanicalLabel:"Mechanics & maintenance",
  vehicleMechanicalPh:"Engine, battery, brakes, recent repairs, service history",
  vehicleDocsLabel:"Paperwork & availability",
  vehicleDocsPh:"Registration, insurance, inspection, import status, test drive possible",
  vehicleDetailsTitle:"Vehicle details",
  vehicleBodyTitle:"Interior / exterior",
  vehicleMechanicalTitle:"Mechanics & maintenance",
  vehicleDocsTitle:"Paperwork & availability"
});

Object.assign(I18N.fr, {
  authFreeTitle:"Choisissez votre compte", authFreeText:"Un compte particulier reste gratuit. Un compte Pro ajoute des outils business avec un abonnement.", authBadge:"Inscription sécurisée",
  createKicker:"Compte particulier", newAccountTitle:"Créer un compte gratuit", newAccountHelp:"Pour vendre vos propres objets, publier gratuitement et discuter avec les acheteurs.", loginKicker:"Connexion", freeGoogle:"Créer gratuitement avec Google", freeApple:"Créer gratuitement avec Apple", createWithEmail:"ou créez votre compte avec email",
  proKicker:"Pour les entreprises", proAccountTitle:"Créer un compte Pro", proAccountHelp:"Pour les commerces et vendeurs réguliers qui veulent plus d'annonces, de visibilité et d'outils.",
  accountFreeNav:"Compte gratuit", accountProNav:"Compte Pro", accountPasswordHint:"8 caractères minimum",
  proBenefit1:"Page business et badge Pro", proBenefit2:"Plus d'annonces et de visibilité", proBenefit3:"45 jours gratuits, sans carte bancaire",
  proGoogle:"Continuer Pro avec Google", proApple:"Continuer Pro avec Apple", proPlansHint:"Comparez le nombre d'annonces, les boosts et la visibilité avant de choisir.", viewProPlans:"Découvrir tous les comptes Pro"
});
Object.assign(I18N.en, {
  authFreeTitle:"Choose your account", authFreeText:"A personal account stays free. A Pro account adds business tools with a subscription.", authBadge:"Secure sign-up",
  createKicker:"Personal account", newAccountTitle:"Create a free account", newAccountHelp:"Sell your own items, post for free, and chat with buyers.", loginKicker:"Log in", freeGoogle:"Create free with Google", freeApple:"Create free with Apple", createWithEmail:"or create your account with email",
  proKicker:"For businesses", proAccountTitle:"Create a Pro account", proAccountHelp:"For businesses and regular sellers who need more listings, visibility, and tools.",
  accountFreeNav:"Free account", accountProNav:"Pro account", accountPasswordHint:"At least 8 characters",
  proBenefit1:"Business page and Pro badge", proBenefit2:"More listings and visibility", proBenefit3:"45 days free, no card required",
  proGoogle:"Continue Pro with Google", proApple:"Continue Pro with Apple", proPlansHint:"Compare listing limits, boosts, and visibility before choosing.", viewProPlans:"Explore all Pro accounts"
});

const G = {
  all:{img:"https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80", alt:"Person browsing a marketplace on a phone"},
  voit:{img:"https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=900&q=80", alt:"Used car parked outdoors"},
  locvoit:{img:"https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?auto=format&fit=crop&w=900&q=80", alt:"Compact rental car on the road"},
  scoot:{img:"https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80", alt:"Motorcycle parked outside"},
  immo:{img:"https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80", alt:"Furnished apartment interior"},
  bat:{img:"https://images.unsplash.com/photo-1569263979104-865ab7cd8d13?auto=format&fit=crop&w=900&q=80", alt:"Boat at a marina"},
  elec:{img:"https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80", alt:"Used laptop and electronics"},
  meub:{img:"https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80", alt:"Second-hand sofa for sale"},
  menag:{img:"https://images.unsplash.com/photo-1586208958839-06c17cacdf08?auto=format&fit=crop&w=900&q=80", alt:"Home appliance refrigerator"},
  mode:{img:"https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=900&q=80", alt:"Second-hand clothes on a rack"},
  dining:{img:"https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80",alt:"Restaurant dining room"},
  tourism:{img:"https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=900&q=80",alt:"Water sports and island activities"},
  transport:{img:"https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=900&q=80",alt:"Road transport"},
  food:{img:"https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80", alt:"Fresh fruit and vegetables at a local market"},
  job:{img:"https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=80", alt:"People working in a local business"},
  gaming:{img:"https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=900&q=80", alt:"Game console and controller for sale"},
  pets:{img:"https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80", alt:"Dog with pet accessories"},
  beauty:{img:"https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80", alt:"Hair salon and beauty service"},
  serv:{img:"https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80", alt:"Cleaning service supplies"},
  pro:{img:"https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80", alt:"Professional tools for sale"},
  lois:{img:"https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=900&q=80", alt:"Beach sport equipment for sale"},
  billet:{img:"https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=900&q=80", alt:"Concert and event ticket listing"},
  bonplan:{img:"https://images.unsplash.com/photo-1607082349566-187342175e2f?auto=format&fit=crop&w=900&q=80", alt:"Discount tags and shopping deal"},
  autres:{img:"https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?auto=format&fit=crop&w=900&q=80", alt:"Miscellaneous household items for sale"}
};

const CATEGORY_PHOTOS = {
  voit:[
    {img:G.voit.img, alt:G.voit.alt},
    {img:"https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=900&q=80", alt:"Used car parked for sale"},
    {img:"https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=80", alt:"Clean used car exterior"},
    {img:"https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=900&q=80", alt:"Car closeup for automotive listing"}
  ],
  locvoit:[
    {img:G.locvoit.img, alt:G.locvoit.alt},
    {img:"https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?auto=format&fit=crop&w=900&q=80", alt:"Car rental vehicle ready for pickup"},
    {img:"https://images.unsplash.com/photo-1441148345475-03a2e82f9719?auto=format&fit=crop&w=900&q=80", alt:"Rental car on a sunny road"}
  ],
  scoot:[
    {img:G.scoot.img, alt:G.scoot.alt},
    {img:"https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80", alt:"Motorbike listed for sale"},
    {img:"https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&w=900&q=80", alt:"Scooter parked near the street"}
  ],
  immo:[
    {img:G.immo.img, alt:G.immo.alt},
    {img:"https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80", alt:"Modern house for rent or sale"},
    {img:"https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80", alt:"Furnished apartment interior"},
    {img:"https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80", alt:"Villa and pool property listing"}
  ],
  bat:[
    {img:G.bat.img, alt:G.bat.alt},
    {img:"https://images.unsplash.com/photo-1569263979104-865ab7cd8d13?auto=format&fit=crop&w=900&q=80", alt:"Sailboat at marina"},
    {img:"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80", alt:"Small leisure boat on water"}
  ],
  elec:[
    {img:G.elec.img, alt:G.elec.alt},
    {img:"https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80", alt:"Laptop for sale"},
    {img:"https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=900&q=80", alt:"Game console and controller"}
  ],
  meub:[
    {img:G.meub.img, alt:G.meub.alt},
    {img:"https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80", alt:"Sofa furniture listing"},
    {img:"https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80", alt:"Wood furniture and home decor"}
  ],
  menag:[
    {img:G.menag.img, alt:G.menag.alt},
    {img:"https://images.unsplash.com/photo-1586208958839-06c17cacdf08?auto=format&fit=crop&w=900&q=80", alt:"Refrigerator appliance for sale"},
    {img:"https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=900&q=80", alt:"Washing machine appliance"}
  ],
  mode:[
    {img:G.mode.img, alt:G.mode.alt},
    {img:"https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=900&q=80", alt:"Clothing rack fashion listing"}
  ],
  food:[
    {img:G.food.img, alt:G.food.alt},
    {img:"https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80", alt:"Freshly prepared meal for sale"},
    {img:"https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=900&q=80", alt:"Cold bottled drinks"},
    {img:"https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80", alt:"Fresh bread and pastries"}
  ],
  job:[
    {img:G.job.img, alt:G.job.alt},
    {img:"https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=900&q=80", alt:"Team hiring and job listing"}
  ],
  gaming:[
    {img:G.gaming.img, alt:G.gaming.alt},
    {img:"https://images.unsplash.com/photo-1593305841991-05c297ba4575?auto=format&fit=crop&w=900&q=80", alt:"Gaming setup and monitor"},
    {img:"https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?auto=format&fit=crop&w=900&q=80", alt:"Video game controller closeup"}
  ],
  pets:[
    {img:G.pets.img, alt:G.pets.alt},
    {img:"https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=900&q=80", alt:"Cat looking at camera"},
    {img:"https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=900&q=80", alt:"Pet grooming supplies"}
  ],
  beauty:[
    {img:G.beauty.img, alt:G.beauty.alt},
    {img:"https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=900&q=80", alt:"Nail care and manicure service"},
    {img:"https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=80", alt:"Hairdresser working in salon"}
  ],
  loisirs:[
    {img:G.lois.img, alt:G.lois.alt}
  ],
  lois:[
    {img:G.lois.img, alt:G.lois.alt},
    {img:"https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=900&q=80", alt:"Surf and leisure equipment"},
    {img:"https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=900&q=80", alt:"Sports leisure equipment"}
  ],
  billet:[
    {img:G.billet.img, alt:G.billet.alt},
    {img:"https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=900&q=80", alt:"Concert and event ticket listing"}
  ],
  serv:[
    {img:G.serv.img, alt:G.serv.alt},
    {img:"https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80", alt:"Cleaning service listing"},
    {img:"https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=900&q=80", alt:"Local professional service"}
  ],
  pro:[
    {img:G.pro.img, alt:G.pro.alt},
    {img:"https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80", alt:"Professional tools for sale"},
    {img:"https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80", alt:"Workshop equipment listing"}
  ],
  bonplan:[
    {img:G.bonplan.img, alt:G.bonplan.alt},
    {img:"https://images.unsplash.com/photo-1607082349566-187342175e2f?auto=format&fit=crop&w=900&q=80", alt:"Local bargain deal"}
  ],
  autres:[
    {img:G.autres.img, alt:G.autres.alt},
    {img:"https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?auto=format&fit=crop&w=900&q=80", alt:"Miscellaneous household items"}
  ]
};

const LISTING_PHOTOS = {
  1:{img:"https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80", alt:"Black used scooter parked outside"},
  2:{img:"https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80", alt:"Furnished apartment living room"},
  3:{img:"https://images.unsplash.com/photo-1569263979104-865ab7cd8d13?auto=format&fit=crop&w=900&q=80", alt:"Boat for sale at a marina"},
  4:{img:"https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=900&q=80", alt:"iPhone on a table"},
  5:{img:"https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80", alt:"Second-hand sofa in a living room"},
  6:{img:"https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80", alt:"Motorbike for sale"},
  7:{img:"https://images.unsplash.com/photo-1586208958839-06c17cacdf08?auto=format&fit=crop&w=900&q=80", alt:"Refrigerator appliance"},
  8:{img:"https://images.unsplash.com/photo-1559329007-40df8a9345d8?auto=format&fit=crop&w=900&q=80", alt:"Restaurant staff working"},
  9:{img:"https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=900&q=80", alt:"Kitesurf and beach sport equipment"},
  10:{img:"https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=900&q=80", alt:"Used car parked outdoors"},
  11:{img:"https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80", alt:"Used laptop for sale"},
  12:{img:"https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80", alt:"Studio apartment interior"},
  13:{img:"https://images.unsplash.com/photo-1569263979104-865ab7cd8d13?auto=format&fit=crop&w=900&q=80", alt:"Small boat at marina"},
  14:{img:"https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80", alt:"Teak outdoor dining table and chairs"},
  15:{img:"https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80", alt:"Professional power tool"},
  16:{img:"https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&w=900&q=80", alt:"Electric bicycle"},
  17:{img:"https://images.unsplash.com/photo-1586208958839-06c17cacdf08?auto=format&fit=crop&w=900&q=80", alt:"Home appliance for sale"},
  18:{img:"https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80", alt:"Cleaning service supplies"},
  19:{img:"https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=900&q=80", alt:"PlayStation game console and controller"},
  20:{img:"https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=900&q=80", alt:"Used compact car parked outdoors"},
  21:{img:"https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=900&q=80", alt:"Stand up paddle board"},
  22:{img:"https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80", alt:"Wood TV cabinet"},
  23:{img:"https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80", alt:"Professional workshop equipment"},
  24:{img:"https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=900&q=80", alt:"Baby furniture and nursery items"},
  25:{img:"https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=80", alt:"Car wheels and tires"},
  26:{img:"https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80", alt:"Language tutoring session"},
  27:{img:"https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?auto=format&fit=crop&w=900&q=80", alt:"Small rental car"},
  28:{img:"https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=900&q=80", alt:"Concert tickets in hand"},
  29:{img:"https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80", alt:"Beach chairs and umbrella"},
  30:{img:"https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?auto=format&fit=crop&w=900&q=80", alt:"Miscellaneous household items"},
  31:{img:"https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80", alt:"Caribbean takeaway meal ready for pickup"},
  32:{img:"https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80", alt:"Fresh local fruit and vegetables"},
  33:{img:"https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80", alt:"Fresh bread and pastries"},
  34:{img:"https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=900&q=80", alt:"Dealer car inventory"},
  35:{img:"https://images.unsplash.com/photo-1605281317010-fe5ffe798166?auto=format&fit=crop&w=900&q=80", alt:"Jet ski on the water"},
  36:{img:"https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80", alt:"Vacation villa with pool"},
  37:{img:"https://images.unsplash.com/photo-1559329007-40df8a9345d8?auto=format&fit=crop&w=900&q=80", alt:"Hotel reception job"},
  38:{img:"https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80", alt:"Villa cleaning service supplies"},
  39:{img:"https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80", alt:"Hair and beauty service"},
  40:{img:"https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=900&q=80", alt:"Game console and games"},
  41:{img:"https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80", alt:"Dog accessories for sale"}
};

// eur/usd roughly paired; drop = price-drop flag
const L = [
  {id:1, t:"Scooter Piaggio Liberty 125, révisé, 2 casques", cat:"scoot", sub:"scooter-sale", side:"fr", area:"Marigot",       cond:"tbe",  cur:"eur", eur:850,  usd:920,  ph:6,  pics:8, pro:false, urgent:true,  feat:true, delivery:"meetup", negotiable:true},
  {id:2, t:"T2 vue lagon, meublé, dispo 1er du mois",        cat:"immo",  sub:"rent-apartment", side:"nl", area:"Simpson Bay", cond:"bon", cur:"usd", eur:1250, usd:1350, ph:2, pics:12, pro:true, urgent:false, feat:true, delivery:"meetup"},
  {id:3, t:"Hobie Cat 16 avec remorque, voiles OK",           cat:"bat",   side:"nl", area:"Simpson Bay",   cond:"bon",  eur:3200, usd:3450, ph:20, pics:6, pro:false, urgent:false, feat:true},
  {id:4, t:"iPhone 13 128 Go, batterie 89%, sous coque",      cat:"elec", sub:"phones", side:"fr", area:"Grand Case",    cond:"tbe",  cur:"eur", eur:360,  usd:390,  ph:1,  pics:5, pro:false, urgent:true,  feat:true, drop:true, delivery:"meetup", negotiable:true},
  {id:5, t:"Canapé rotin 3 places + coussins déperlants",     cat:"meub",  side:"nl", area:"Cole Bay",      cond:"bon",  cur:"usd", eur:210,  usd:225,  ph:9,  pics:4, pro:false, urgent:false, delivery:"delivery", negotiable:true},
  {id:6, t:"Yamaha 4x4 Kodiak 450, entretien à jour",         cat:"scoot", sub:"motorbike-sale", side:"nl", area:"Dutch Quarter", cond:"tbe",  cur:"usd", eur:4800, usd:5150, ph:30, pics:10,pro:false, urgent:false},
  {id:7, t:"Frigo américain Samsung, froid ventilé",          cat:"menag", side:"fr", area:"Cul-de-Sac",    cond:"bon",  cur:"eur", eur:290,  usd:315,  ph:14, pics:3, pro:false, urgent:false, delivery:"delivery"},
  {id:8, t:"Serveur / barman expérimenté - Baie Orientale",   cat:"job", sub:"hospitality",  side:"fr", area:"Baie Orientale",cond:"neuf", cur:"eur", eur:0, usd:0, ph:5, pics:1, pro:true, urgent:true, salary:true},
  {id:9, t:"Kitesurf Duotone 10m + barre, pack complet",      cat:"lois",  side:"nl", area:"Cupecoy",       cond:"tbe",  cur:"usd", eur:640,  usd:690,  ph:26, pics:7, pro:false, urgent:false, feat:true},
  {id:10,t:"Suzuki Jimny 2019, clim, 62 000 km",              cat:"voit",  sub:"car-sale", side:"nl", area:"Philipsburg", cond:"tbe", cur:"usd", eur:14500,usd:15600,ph:3, pics:14,pro:true, urgent:false, drop:true, delivery:"pickup", negotiable:true, feat:true},
  {id:11,t:"MacBook Air M1, 8/256, clavier AZERTY",           cat:"elec", sub:"laptops", side:"fr", area:"Marigot",       cond:"tbe",  cur:"eur", eur:560,  usd:605,  ph:7,  pics:6, pro:false, urgent:false, delivery:"meetup", negotiable:true},
  {id:12,t:"Studio Grand Case, pieds dans l'eau, courte durée",cat:"immo", sub:"rent-apartment", side:"fr", area:"Grand Case", cond:"bon", cur:"eur", eur:900, usd:970, ph:11, pics:9, pro:true, urgent:false},
  {id:13,t:"Annexe 3,10 m + moteur Tohatsu 9.8, révisé",      cat:"bat",   side:"nl", area:"Simpson Bay",   cond:"bon",  eur:2100, usd:2260, ph:19, pics:5, pro:false, urgent:false},
  {id:14,t:"Lot 6 chaises teck jardin + table pliante",       cat:"meub",  side:"fr", area:"Sandy Ground",  cond:"corr", cur:"eur", eur:120, usd:130, ph:34, pics:4, pro:false, urgent:false},
  {id:15,t:"Groupe électrogène Honda 2 kVA, insonorisé",      cat:"pro",   side:"nl", area:"Cole Bay",      cond:"tbe",  cur:"usd", eur:430,  usd:465,  ph:16, pics:3, pro:true, urgent:true},
  {id:16,t:"Vélo électrique VTC, 2 batteries, phare neuf",    cat:"lois",  side:"fr", area:"Quartier d'Orléans",cond:"bon",cur:"eur", eur:520, usd:560, ph:22, pics:6, pro:false, urgent:false, drop:true},
  {id:17,t:"Climatiseur split 12000 BTU, pose incluse",       cat:"menag", side:"nl", area:"Maho",          cond:"neuf", cur:"usd", eur:340,  usd:365,  ph:8,  pics:2, pro:true, urgent:false, delivery:"delivery"},
  {id:18,t:"Ménage villas & check-out, équipe dispo",         cat:"serv",  side:"nl", area:"Cupecoy",       cond:"neuf", cur:"usd", eur:0, usd:0, ph:12, pics:1, pro:true, urgent:false, salary:true, delivery:"delivery"},
  {id:19,t:"PS5 + 2 manettes + 4 jeux, boîte d'origine",      cat:"elec", sub:"gaming", side:"fr", area:"Marigot",       cond:"tbe",  cur:"eur", eur:380,  usd:410,  ph:4,  pics:5, pro:false, urgent:true},
  {id:20,t:"Renault Clio IV 2016, CT OK, 1re main",           cat:"voit",  sub:"car-sale", side:"fr", area:"Cul-de-Sac", cond:"bon", cur:"eur", eur:6200, usd:6700, ph:28, pics:11,pro:false, urgent:false},
  {id:21,t:"Paddle gonflable 10'6 + pagaie carbone",          cat:"lois",  side:"nl", area:"Simpson Bay",   cond:"tbe",  cur:"usd", eur:250,  usd:270,  ph:15, pics:4, pro:false, urgent:false},
  {id:22,t:"Meuble TV manguier massif, 1,60 m",               cat:"meub",  side:"fr", area:"Baie Orientale",cond:"tbe",  cur:"eur", eur:180,  usd:195,  ph:40, pics:3, pro:false, urgent:false, reserved:true},
  {id:23,t:"Compresseur plongée Bauer, 225 bar, révisé",      cat:"pro",   side:"nl", area:"Philipsburg",   cond:"bon",  cur:"usd", eur:2600, usd:2800, ph:33, pics:6, pro:true, urgent:false},
  {id:24,t:"Table à langer + transat + parc, lot bébé",       cat:"meub",  side:"fr", area:"Grand Case",    cond:"bon",  cur:"eur", eur:90, usd:98, ph:9, pics:5, pro:false, urgent:false, sold:true},
  {id:25,t:"Jantes 17\" + pneus été 205/45, jeu de 4",        cat:"voit",  sub:"auto-parts", side:"nl", area:"Cole Bay", cond:"corr", cur:"usd", eur:220, usd:238, ph:21, pics:4, pro:false, urgent:false},
  {id:26,t:"Cours de français & anglais, particuliers",       cat:"serv",  side:"fr", area:"Marigot",       cond:"neuf", cur:"eur", eur:0, usd:0, ph:17, pics:1, pro:false, urgent:false, salary:true},
  {id:27,t:"Hyundai i10 automatique à louer - journée ou semaine", cat:"locvoit", side:"nl", area:"Maho", cond:"tbe", cur:"usd", eur:42, usd:45, ph:2, pics:7, pro:true, urgent:false, delivery:"pickup"},
  {id:28,t:"2 billets concert local samedi soir",             cat:"billet",side:"fr", area:"Marigot",       cond:"neuf", cur:"eur", eur:35, usd:38, ph:6, pics:2, pro:false, urgent:true},
  {id:29,t:"Bon plan: lot parasol + 2 chaises plage",         cat:"lois",  side:"nl", area:"Mullet Bay",   cond:"bon",  cur:"usd", eur:55, usd:60, ph:10, pics:4, pro:false, urgent:false},
  {id:30,t:"Cartons de déménagement propres, lot complet",    cat:"autres",side:"fr", area:"Concordia",     cond:"bon",  cur:"eur", eur:20, usd:22, ph:13, pics:3, pro:false, urgent:false},
  {id:31,t:"Colombo de poulet maison - portion à emporter", te:"Homemade chicken colombo - takeaway portion", cat:"food", sub:"prepared-food", side:"fr", area:"Marigot", cond:"neuf", cur:"eur", eur:12, usd:13, ph:2, pics:3, pro:true, urgent:false, feat:true, delivery:"pickup", desc:"Préparé le jour même. Commande avant 11 h et retrait à Marigot entre 12 h et 14 h.", desce:"Prepared the same day. Order before 11 a.m. and collect in Marigot between noon and 2 p.m."},
  {id:32,t:"Panier de fruits et légumes locaux", te:"Local fruit and vegetable box", cat:"food", sub:"fresh-produce", side:"nl", area:"Philipsburg", cond:"neuf", cur:"usd", eur:23, usd:25, ph:4, pics:5, pro:true, urgent:false, delivery:"delivery", desc:"Produits locaux de saison. Réservez votre panier dans le chat et récupérez-le à Philipsburg.", desce:"Seasonal local produce. Reserve your box in chat and collect it in Philipsburg."},
  {id:33,t:"Viennoiseries fraîches - boîte de 8", te:"Fresh pastries - box of 8", cat:"food", sub:"bakery", side:"fr", area:"Grand Case", cond:"neuf", cur:"eur", eur:16, usd:18, ph:5, pics:4, pro:true, urgent:false, delivery:"pickup", desc:"Croissants et pains au chocolat préparés le matin. Réservation recommandée.", desce:"Croissants and pain au chocolat baked in the morning. Pre-ordering is recommended."},
  {id:34,t:"Toyota Hilux double cabine - inventaire concessionnaire", te:"Toyota Hilux double cab - dealer inventory", cat:"voit", sub:"dealer-inventory", side:"nl", area:"Philipsburg", cond:"tbe", cur:"usd", eur:25200, usd:27200, ph:3, pics:16, pro:true, urgent:false, feat:true, delivery:"pickup", desc:"Véhicule visible chez le concessionnaire. Financement et reprise possibles sur demande.", desce:"Vehicle available at the dealership. Financing and trade-in available on request."},
  {id:35,t:"Jet ski Yamaha VX Cruiser 2021", te:"2021 Yamaha VX Cruiser jet ski", cat:"bat", sub:"jet-ski-sale", side:"fr", area:"Baie Nettlé", cond:"bon", cur:"eur", eur:7600, usd:8200, ph:18, pics:9, pro:false, urgent:false, delivery:"meetup", negotiable:true, feat:true},
  {id:36,t:"Villa 2 chambres - location vacances Orient Bay", te:"2-bedroom villa - Orient Bay vacation rental", cat:"immo", sub:"vacation-rental", side:"fr", area:"Baie Orientale", cond:"tbe", cur:"eur", eur:185, usd:200, ph:12, pics:14, pro:true, urgent:false, delivery:"meetup", feat:true},
  {id:37,t:"Offre d'emploi: réceptionniste hôtel - Maho", te:"Job offer: hotel receptionist - Maho", cat:"job", sub:"paid-job-post", side:"nl", area:"Maho", cond:"neuf", cur:"usd", eur:0, usd:0, ph:4, pics:1, pro:true, urgent:true, salary:true},
  {id:38,t:"Service nettoyage villas - check-in / check-out", te:"Villa cleaning service - check-in / check-out", cat:"serv", sub:"cleaning", side:"fr", area:"Terres Basses", cond:"neuf", cur:"eur", eur:0, usd:0, ph:9, pics:4, pro:true, urgent:false, salary:true, delivery:"delivery"},
  {id:39,t:"Coiffure braids & brushing à domicile", te:"Braids and blowout at-home hair service", cat:"beauty", sub:"hairdresser", side:"nl", area:"Cole Bay", cond:"neuf", cur:"usd", eur:0, usd:0, ph:7, pics:5, pro:true, urgent:false, salary:true, delivery:"meetup", feat:true},
  {id:40,t:"Nintendo Switch OLED + 3 jeux", te:"Nintendo Switch OLED + 3 games", cat:"gaming", sub:"nintendo", side:"fr", area:"Marigot", cond:"tbe", cur:"eur", eur:240, usd:260, ph:6, pics:5, pro:false, urgent:true, delivery:"meetup", negotiable:true, feat:true},
  {id:41,t:"Accessoires chien: panier, laisse, gamelles", te:"Dog accessories: bed, leash, bowls", cat:"pets", sub:"pet-supplies", side:"nl", area:"Simpson Bay", cond:"bon", cur:"usd", eur:42, usd:45, ph:16, pics:4, pro:false, urgent:false, delivery:"pickup", negotiable:true}
];

const BASE_LISTINGS = L.map(item=>({...item}));

/* ---------------- STATE ---------------- */
const state = {
  lang:"en", langExplicit:false, cur:"eur", cat:"all",
  q:"", area:"",
  subcat:"",
  sides:new Set(), conds:new Set(),
  sellerType:"all", availability:"all", handover:"all", features:new Set(),
  sort:"recent", view:"grid",
  favs:new Set(), saved:[], user:null
};

let userListings = [];
let adminTab = "overview";
let adminReports = [];
let adminBanned = [];
let adminProfiles = [];
let adminListingRecords = null;
let adminCategoryStatus = {};
let adminModerationRules = { categories:[], keywords:[] };
let adminAdCampaigns = [];
let adminDailyCounts = [];
// Visits/views per day and grouped JavaScript errors (admin_site_stats).
let adminSiteStats = {days:[], errors:[]};
let adminListingSearch = "";
let adminUserSearch = "";
let postFormRevision = 0;
let postPhotoRevision = 0;
let postPhotosPending = false;
const pendingPostSaves = new Set();
let selectedPostThumbnails = [];
const PRO_PHOTO_LIMIT = 20; // photos per listing with an active Pro plan (8 otherwise)
let selectedPostPhotos = [];   // aperçus (data URL) pour l'affichage
let selectedPostFiles = [];    // File d'origine, pour l'upload Supabase Storage
let selectedPostThumbFiles = []; // miniature ~480px par photo (même ordre), pour uploadPhotos
let usersByEmail = {};
let pendingAuthAction = null;
let pendingProSignup = null;
let pendingSignupOtp = null; // { email, name, accountType, accountPlan } en attente du code de confirmation
// Survit à un rechargement ou à une fermeture d'onglet : sans cela le compte
// reste non confirmé et l'écran du code ne revient jamais. Le mot de passe
// n'est jamais stocké ; après confirmation on demande une connexion manuelle.
const PENDING_SIGNUP_KEY = "bst-pending-signup";
const PENDING_SIGNUP_MAX_AGE = 60 * 60 * 1000;
function savePendingSignup(pending){
  try { localStorage.setItem(PENDING_SIGNUP_KEY, JSON.stringify({ email: pending.email, userId: pending.userId, savedAt: Date.now() })); } catch(e){}
}
function clearPendingSignup(){
  try { localStorage.removeItem(PENDING_SIGNUP_KEY); } catch(e){}
}
function restorePendingSignup(){
  try {
    const saved = JSON.parse(localStorage.getItem(PENDING_SIGNUP_KEY) || "null");
    if(saved && saved.email && saved.userId && Date.now() - Number(saved.savedAt || 0) < PENDING_SIGNUP_MAX_AGE){
      return { email: saved.email, userId: saved.userId, password: "" };
    }
  } catch(e){}
  clearPendingSignup();
  return null;
}
function showSignupOtpStep(visible){
  document.getElementById("signupFields").hidden = visible;
  document.getElementById("signupSubmitRow").hidden = visible;
  document.getElementById("signupOtpStep").hidden = !visible;
}
function cancelSignupCode(){
  pendingSignupOtp = null;
  clearPendingSignup();
  document.getElementById("signupOtpError").textContent = "";
  document.getElementById("signupOtpCode").value = "";
  showSignupOtpStep(false);
}
let pendingPaymentExistingUser = false;
let pendingAfterPayment = null;
let pendingSelectedProPlan = null;
let pendingBoostListingId = null;
let pendingBoostDays = 7;
let editingListingId = null;

const chatThreads = {};
let unreadMessageCount = 0;
let inboxConversationCount = 0; // real conversations on the server, known from sign-in (not only chats opened here)

/* ================= NOTIFICATIONS (cloche + panneau) ================= */
// Keep the browser fallback aligned with confirm_listing_available in SQL.
const LISTING_ACTIVE_DAYS = 30;
let notifications = [];          // { id, kind, title, text, at, seen, listingId, convKey }
let dismissedNotificationIds = new Set();
let notifPanelOpen = false;
let notifPanelTrigger = null;

function notifIcon(kind){
  const icon = kind === "message" ? "mail" : "bell";
  return '<img src="icons/market/' + icon + '.svg" alt="" aria-hidden="true">';
}

function unseenNotifCount(){
  return notifications.filter(n=>!n.seen && canShowNotification(n)).length;
}

function isFreeSeller(){
  return state.user?.accountType === "personal" &&
    (state.user.accountPlan || "personal-free") === "personal-free";
}

function canShowNotification(notification){
  return notification.kind !== "listing_expiring" || isFreeSeller();
}

function refreshNotifBadge(){
  const n = unseenNotifCount();
  ["notifCount", "mobileNotifCount"].forEach(id=>{
    const badge = document.getElementById(id);
    if(!badge) return;
    badge.textContent = String(n);
    badge.hidden = n === 0;
  });
}

async function refreshPushControl(){
  const wrap = document.getElementById("pushControl");
  const text = document.getElementById("pushStatusText");
  const btn = document.getElementById("pushToggle");
  if(!wrap || !text || !btn) return;
  if(!(window.Push && Push.supported && Push.supported())){
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  btn.setAttribute("aria-label", t().notifDevice);
  if(!state.user || state.user.provider !== "supabase"){
    text.textContent = t().pushLogin;
    btn.textContent = "Off";
    btn.setAttribute("aria-checked", "false");
    btn.disabled = true;
    btn.classList.remove("is-on");
    return;
  }
  btn.disabled = false;
  const status = await Push.status();
  btn.classList.toggle("is-on", status === "on");
  btn.textContent = status === "on" ? "On" : "Off";
  btn.setAttribute("aria-checked", String(status === "on"));
  text.textContent = status === "on" ? t().pushOn
    : status === "denied" ? t().pushDenied
    : status === "unsupported" ? t().pushUnsupported
    : t().notifPushHint;
  btn.disabled = status === "denied" || status === "unsupported";
  refreshPushCard();
}

async function togglePushNotifications(e){
  if(e) e.stopPropagation();
  const btn = document.getElementById("pushToggle");
  if(btn) btn.disabled = true;
  if(!state.user || state.user.provider !== "supabase"){
    showToast(t().pushLogin);
    await refreshPushControl();
    return;
  }
  const status = window.Push && Push.status ? await Push.status() : "unsupported";
  const result = status === "on" ? await Push.disable() : await Push.enable();
  await refreshPushControl();
  showToast(result && result.ok
    ? (status === "on" ? t().pushReady : t().pushOn)
    : (state.lang === "fr" ? "Alertes non activées." : "Alerts not enabled."));
}

function pushNotification(note){
  const entry = {
    id: note.id || ("n-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6)),
    kind: note.kind || "generic",
    title: note.title || "",
    text: note.text || "",
    at: note.at || new Date().toISOString(),
    seen: false,
    listingId: note.listingId ?? null,
    convKey: note.convKey ?? null,
    actionRequired: !!note.actionRequired,
    backendId: note.backendId ?? null
  };
  if(dismissedNotificationIds.has(entry.id)) return;
  const existing = notifications.find(n=>n.id === entry.id);
  if(existing){
    existing.title = entry.title;
    existing.text = entry.text;
    existing.at = entry.at;
    existing.listingId = entry.listingId;
    existing.convKey = entry.convKey;
  }else if(entry.convKey && notifications.some(n=>!n.seen && n.convKey === entry.convKey && n.kind === entry.kind)){
    const prev = notifications.find(n=>!n.seen && n.convKey === entry.convKey && n.kind === entry.kind);
    prev.text = entry.text; prev.at = entry.at;
  }else{
    notifications.unshift(entry);
  }
  notifications = notifications.slice(0, 40);
  persistState();
  refreshNotifBadge();
  if(notifPanelOpen) renderNotifPanel();
}

function renderNotifPanel(){
  const list = document.getElementById("notifList");
  if(!list) return;
  const visible = notifications.filter(canShowNotification);
  const clear = document.querySelector("#notifPanel .notif-clear");
  if(clear) clear.hidden = !visible.length;
  document.querySelector("#notifPanel .notif-close")?.setAttribute("aria-label", t().notifClose);
  if(!visible.length){
    list.innerHTML = `<div class="notif-empty"><span class="notif-empty-icon" aria-hidden="true"><img src="icons/market/bell.svg" alt=""><span class="notif-empty-check"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m3 8 3 3 7-7"/></svg></span></span><b>${esc(t().notifEmptyTitle)}</b><p>${esc(t().notifEmptyBody)}</p></div>`;
    return;
  }
  list.innerHTML = visible.map(n=>`
    <div class="notif-item ${n.seen ? "" : "unseen"}">
    <button type="button" class="notif-open" data-notif-id="${esc(n.id)}" data-click="openNotification" data-click-args='${dataArgs(["__DATA__:notifId"])}'>
      <span class="notif-ico" aria-hidden="true">${notifIcon(n.kind)}</span>
      <span class="notif-item-main">
        <b>${esc(n.title)}</b>
        <span>${esc(n.text)}</span>
      </span>
      <span class="notif-time">${notifWhen(n.at)}</span>
    </button>
    ${notificationActionsHTML(n)}</div>`).join("");
}

function notificationActionsHTML(n){
  if(n.kind !== "listing_expiring" || !n.listingId) return "";
  const p = idKey(n.listingId);
  return `<div class="notif-actions">
    <button type="button" class="notif-action keep" data-click="confirmListingAvailable" data-click-args='${dataArgs([p, "__EVENT__"])}'>${state.lang==="fr" ? "Oui, garder" : "Keep listing"}</button>
    <button type="button" class="notif-action sold" data-click="markSoldAndRemove" data-click-args='${dataArgs([p, "__EVENT__"])}'>${state.lang==="fr" ? "Marquer comme vendu" : "Mark as sold"}</button>
  </div>`;
}

function notifWhen(at){
  const d = new Date(at);
  if(isNaN(d)) return "";
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if(mins < 1) return state.lang==="fr" ? "à l'instant" : "now";
  if(mins < 60) return mins + " min";
  const hrs = Math.round(mins / 60);
  if(hrs < 24) return hrs + " h";
  return d.toLocaleDateString(state.lang==="fr" ? "fr-FR" : "en-US", {day:"2-digit", month:"2-digit"});
}

function toggleNotifPanel(e){
  if(e) e.stopPropagation();
  notifPanelOpen = !notifPanelOpen;
  const panel = document.getElementById("notifPanel");
  if(notifPanelOpen) notifPanelTrigger = e?.target?.closest('[data-click="toggleNotifPanel"]') || document.querySelector('[data-click="toggleNotifPanel"]:focus');
  if(panel) panel.hidden = !notifPanelOpen;
  document.querySelectorAll('[data-click="toggleNotifPanel"]').forEach(button=>button.setAttribute("aria-expanded", String(notifPanelOpen)));
  if(notifPanelOpen){
    refreshPushControl();
    renderNotifPanel();
    refreshBackendNotifications();
    notifications.forEach(n=>{
      if(!canShowNotification(n)) return;
      if(!n.seen && n.kind !== "listing_expiring" && n.backendId && window.SB && SB.markNotificationRead) SB.markNotificationRead(n.backendId);
      n.seen = true;
    });
    persistState();
    refreshNotifBadge();
  }
}

function closeNotifPanel(restoreFocus = false){
  if(!notifPanelOpen) return;
  notifPanelOpen = false;
  const panel = document.getElementById("notifPanel");
  if(panel) panel.hidden = true;
  document.querySelectorAll('[data-click="toggleNotifPanel"]').forEach(button=>button.setAttribute("aria-expanded", "false"));
  if(restoreFocus && notifPanelTrigger?.isConnected) notifPanelTrigger.focus();
}

function clearNotifications(){
  notifications.forEach(n=>dismissedNotificationIds.add(n.id));
  notifications = [];
  persistState();
  refreshNotifBadge();
  renderNotifPanel();
}

function openNotification(id){
  const n = notifications.find(x=>x.id === id);
  closeNotifPanel();
  if(!n) return;
  if(n.kind === "message"){
    openConversation(n.convKey);
  }else if(n.listingId){
    openListing(n.listingId);
  }
}

document.addEventListener("click", (e)=>{
  if(notifPanelOpen && !e.target.closest('.notif-wrap, [data-click="toggleNotifPanel"]')) closeNotifPanel();
});
document.addEventListener("keydown", (e)=>{ if(e.key === "Escape") closeNotifPanel(true); });

Object.assign(window, { toggleNotifPanel, clearNotifications, openNotification, refreshPushControl, refreshPushCard, togglePushNotifications });

function setUnreadMessageCount(count){
  unreadMessageCount = Math.max(0, Number(count) || 0);
  const badge = document.getElementById("msgCount");
  if(!badge) return;
  badge.textContent = String(unreadMessageCount);
  badge.hidden = unreadMessageCount === 0;
  // The profile's Messages count shows the same red number, live.
  document.querySelectorAll(".pf-msg-dot").forEach(dot=>{
    dot.textContent = unreadMessageCount > 99 ? "99+" : String(unreadMessageCount);
    dot.hidden = unreadMessageCount === 0;
  });
  document.querySelectorAll(".pf-msg-count").forEach(n=>{ n.textContent = String(profileConversationCount()); });
}
function profileConversationCount(){
  return Math.max(inboxConversationCount, inboxConvs.filter(c=>c.real !== false).length, Object.keys(chatThreads).length);
}

async function refreshMessageBadge(inbox){
  if(!(window.SB && SB.enabled()) || !state.user || state.user.provider !== "supabase"){
    setUnreadMessageCount(0);
    return;
  }
  const userId = state.user.id;
  let conversations = inbox;
  try{ if(!conversations) conversations = await SB.fetchInbox(); }catch(e){}
  if(!conversations || state.user?.id !== userId) return;
  inboxConversationCount = conversations.length;
  setUnreadMessageCount(conversations.reduce((total, conversation)=>total + (Number(conversation.unread) || 0), 0));
  seedMessageNotifications(conversations);
}

/* Une notification "message" par conversation ayant des messages non lus. */
function seedMessageNotifications(conversations){
  if(typeof pushNotification !== "function") return;
  conversations.forEach(conv=>{
    if(!conv.unread) return;
    if(notifications.some(n=>n.convKey === conv.key && n.kind === "message")) return;
    const last = conv.messages[conv.messages.length - 1];
    const l = L.find(x=>String(x.id) === String(conv.listingId));
    const fromName = conv.otherName || (l ? sellerName(l) : (state.lang==="fr" ? "un utilisateur" : "a user"));
    pushNotification({
      id: "seed-" + conv.key,
      kind: "message",
      title: (state.lang==="fr" ? "Message de " : "Message from ") + fromName,
      text: last ? last.body : "",
      at: conv.lastAt || new Date().toISOString(),
      listingId: l ? l.id : conv.listingId,
      convKey: conv.key
    });
  });
}

function listingCreatedAtMs(l){
  const raw = l?.createdAt || l?.created_at;
  const parsed = raw ? new Date(raw).getTime() : NaN;
  if(Number.isFinite(parsed)) return parsed;
  const numericId = Number(l?.id);
  return Number.isFinite(numericId) ? numericId : NaN;
}

function listingReminderDue(l){
  const explicit = l?.expiresAt ? new Date(l.expiresAt).getTime() : NaN;
  const created = listingCreatedAtMs(l);
  if(!Number.isFinite(explicit) && !Number.isFinite(created)) return false;
  const expiresAt = Number.isFinite(explicit) ? explicit : created + LISTING_ACTIVE_DAYS * 86400000;
  return expiresAt <= Date.now();
}

function listingReminderCopy(title){
  return state.lang === "fr"
    ? {title:"Votre article est-il vendu ?", text:`${title} est en ligne depuis 30 jours. Marquez-le comme vendu ou gardez l’annonce en ligne.`}
    : {title:"Has your item sold?", text:`${title} has been listed for 30 days. Mark it as sold or keep it listed.`};
}

function seedListingExpiryNotifications(){
  notifications = notifications.filter(n=>!String(n.id || "").startsWith("listing-expiry-"));
  if(!isFreeSeller() || state.user.provider === "supabase") return;
  L.forEach(l=>{
    if(!isOwnListing(l) || listingIsSold(l) || !listingReminderDue(l)) return;
    pushNotification({
      id: `listing-sale-${idKey(l.id)}`,
      kind: "listing_expiring",
      ...listingReminderCopy(titleFor(l)),
      at: new Date().toISOString(),
      listingId: l.id,
      actionRequired: true
    });
  });
}

function removeListingExpiryNotifications(id){
  notifications = notifications.filter(n=>!(n.kind === "listing_expiring" && idKey(n.listingId) === idKey(id)));
}

async function refreshBackendNotifications(){
  if(!(window.SB && SB.enabled() && SB.fetchNotifications) || !state.user || state.user.provider !== "supabase") return;
  const userId = state.user.id;
  let rows;
  try{ rows = await SB.fetchNotifications(); }catch(e){}
  if(!Array.isArray(rows) || state.user?.id !== userId) return;
  rows.forEach(row=>{
    const kind = row.kind === "listing_renewal_required" ? "listing_expiring" : row.kind;
    if(!canShowNotification({kind})) return;
    const copy = kind === "listing_expiring" && row.metadata?.listing_title
      ? listingReminderCopy(row.metadata.listing_title)
      : {title:row.title, text:row.body};
    pushNotification({
      id: `db-${row.id}`,
      backendId: row.id,
      kind,
      ...copy,
      at: row.created_at,
      listingId: row.listing_id,
      actionRequired: row.action_required
    });
  });
}

function loadLocalState(){
  try{
    const raw = localStorage.getItem("bstsxm-state");
    if(!raw) return;
    const data = JSON.parse(raw);
    const nativeApp = !!window.Capacitor?.isNativePlatform?.();
    state.langExplicit = data.langExplicit === true;
    // Old site snapshots saved the initial French default as if it were a choice.
    // Web returns to English once; explicit choices and native preferences survive.
    if((state.langExplicit || nativeApp) && data.lang && I18N[data.lang]) state.lang = data.lang;
    if(data.cur) state.cur = data.cur;
    if(data.user) state.user = normalizeUser(data.user);
    if(data.usersByEmail) usersByEmail = data.usersByEmail;
    if(state.user?.email) usersByEmail[state.user.email.toLowerCase()] = state.user;
    if(data.favs) state.favs = new Set(data.favs.map(idKey));
    if(data.saved) state.saved = data.saved.map((item,index)=>
      typeof item === "string" ? {id:`legacy-${index}`,label:item} : item);
    if(data.adminReports) adminReports = data.adminReports;
    if(data.adminBanned) adminBanned = data.adminBanned;
    if(data.adminCategoryStatus) adminCategoryStatus = data.adminCategoryStatus;
    if(Array.isArray(data.notifications)) notifications = data.notifications.slice(0, 40);
    if(Array.isArray(data.dismissedNotificationIds)) dismissedNotificationIds = new Set(data.dismissedNotificationIds);
    if(data.chatThreads && isLocalDevHost()){
      Object.keys(chatThreads).forEach(k=>delete chatThreads[k]);
      Object.assign(chatThreads, data.chatThreads);
    }
    if(data.userListings){
      userListings = data.userListings;
      L.unshift(...userListings);
    }
    // Local accounts are strictly a localhost demo aid. Never revive a
    // browser-stored password hash or a forged local identity in production.
    if(!isLocalDevHost()){
      usersByEmail = {};
      if(state.user && state.user.provider === "local") state.user = null;
    }
  }catch(e){}
}

// Paying (or granted) Pro members get no interstitial in the store apps (they keep
// banners and the app-open ad); free-trial accounts see every ad (owner, 2026-12-24): native-admob.js reads this flag and listens for the event.
function syncAdFree(){
  const adFree = !!(hasActiveProSubscription() && isPaidPlan(state.user.accountPlan));
  if(window.__BST_AD_FREE__ === adFree) return;
  window.__BST_AD_FREE__ = adFree;
  window.dispatchEvent(new Event("bst:ad-free"));
}

function restoreListingsIfNeeded(){
  if(L.length) return;
  L.push(...BASE_LISTINGS.map(item=>({...item})));
  if(userListings.length){
    const existingIds = new Set(L.map(item=>String(item.id)));
    L.unshift(...userListings.filter(item=>!existingIds.has(String(item.id))));
  }
}

function persistState(){
  localStorage.setItem("bstsxm-state", JSON.stringify({
    lang:state.lang, langExplicit:state.langExplicit, cur:state.cur, user:state.user,
    usersByEmail:isLocalDevHost() ? usersByEmail : {},
    favs:[...state.favs], saved:state.saved,
    chatThreads:isLocalDevHost() ? chatThreads : {},
    userListings,
    adminReports,
    adminBanned,
    adminCategoryStatus,
    notifications,
    dismissedNotificationIds:[...dismissedNotificationIds]
  }));
  syncAdFree();
}

function isLocalDevHost(){
  return location.hostname === "localhost" || location.hostname === "127.0.0.1";
}

function createLocalAdminUser(email="admin@local.test"){
  const name = email.split("@")[0] || "Admin Test";
  return normalizeUser({
    id:`admin-${name}`,
    email,
    name,
    role:"admin",
    avatar:initials(name, email),
    accountType:"personal",
    accountPlan:"personal-free",
    provider:"local"
  });
}

function applyLocalAdminTestMode(){
  const params = new URLSearchParams(location.search || "");
  if(!isLocalDevHost() || !params.has("local") || !params.has("admin")) return;
  const user = createLocalAdminUser(params.get("email") || "admin@local.test");
  state.user = user;
  usersByEmail[user.email.toLowerCase()] = user;
}

/* ---------------- HELPERS ---------------- */
const t = () => I18N[state.lang];
const money = (n, c) => (c==="eur"?"€":"$") + Number(n || 0).toLocaleString("en-US");
function listingLocationHTML(area){
  return area ? `<span class="listing-location notranslate" translate="no">${esc(area)}</span>` : "";
}

function esc(s){
  return String(s ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  }[ch]));
}
/* HTML-escaping an href/src is not enough — a "javascript:" (or "data:")
 * URL contains none of the characters esc() touches, so it survives
 * escaping intact and runs in the visitor's session when clicked.
 * Only allow http(s) links (and same-origin absolute paths) through. */
function setupPasswordVisibilityControls(){
  document.querySelectorAll('input[type="password"]').forEach(input=>{
    if(input.closest(".password-field-control")) return;
    const wrapper = document.createElement("div");
    wrapper.className = "password-field-control";
    input.parentNode.insertBefore(wrapper, input);
    wrapper.appendChild(input);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "password-visibility-toggle";
    button.setAttribute("aria-label", state.lang === "fr" ? "Afficher le mot de passe" : "Show password");
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-controls", input.id);
    button.title = button.getAttribute("aria-label");
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="password-eye-slash" d="m3 3 18 18"/></svg>';
    button.addEventListener("click", ()=>{
      const visible = input.type === "password";
      input.type = visible ? "text" : "password";
      wrapper.classList.toggle("password-is-visible", visible);
      button.setAttribute("aria-pressed", String(visible));
      const label = visible
        ? (state.lang === "fr" ? "Masquer le mot de passe" : "Hide password")
        : (state.lang === "fr" ? "Afficher le mot de passe" : "Show password");
      button.setAttribute("aria-label", label);
      button.title = label;
    });
    const form = input.closest("form");
    if(form) form.addEventListener("reset", ()=>{
      input.type = "password";
      wrapper.classList.remove("password-is-visible");
      button.setAttribute("aria-pressed", "false");
      const label = state.lang === "fr" ? "Afficher le mot de passe" : "Show password";
      button.setAttribute("aria-label", label);
      button.title = label;
    });
    wrapper.appendChild(button);
  });
}

function safeUrl(u){
  if(typeof u !== "string") return "";
  if(/^https?:\/\//i.test(u)) return u;
  if(/^\/(?!\/)/.test(u)) return u;
  return "";
}
// "my-shop.com" as people type it -> "https://my-shop.com/"; "" when it is not a web address.
function websiteUrl(value){
  const text = String(value || "").trim();
  if(!text) return "";
  try {
    const url = new URL("https://" + text.replace(/^https?:\/\//i, ""));
    return /^[^.\s%]+(\.[^.\s%]+)+$/.test(url.hostname) && !url.username && url.href.length <= 300 ? url.href : "";
  } catch(e){ return ""; }
}
function idKey(id){
  return String(id ?? "");
}
function jsArg(value){
  return esc(JSON.stringify(idKey(value)));
}

/* ------------------------------------------------------------------
 * CSP event delegation -- replaces inline on*= attributes so script-src
 * can drop 'unsafe-inline'. Most of the UI is rendered via innerHTML
 * (listing cards, admin rows, modals) and re-rendered constantly, so a
 * single delegated listener per event type -- bound once here, never
 * re-bound -- is what has to survive every future re-render, instead of
 * attaching/detaching individual listeners on elements that get thrown
 * away and recreated on every render() call.
 *
 * Markup: data-click="fnName" data-click-args='["a", "__EVENT__"]'
 * (same pattern for data-change/data-input/data-keydown/data-submit).
 * Args are JSON; three sentinel strings resolve to live values at
 * dispatch time instead of being frozen at render time: "__EVENT__" the
 * DOM event, "__THIS__" the element, "__VALUE__" el.value. "__DATA__:x"
 * resolves to el.dataset.x.
 *
 * Dispatch walks UP from event.target through every ancestor carrying a
 * data-<event> attribute (innermost first) -- not just the nearest one
 * -- so it matches real bubbling: an inner handler calling
 * event.stopPropagation() still stops an outer one from also firing,
 * exactly like the inline data-click="stopEventPropagation" data-click-args='${dataArgs(["__EVENT__"])}' pattern it
 * replaces relied on. ------------------------------------------------ */
function dataArgs(arr){
  return JSON.stringify(arr).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/'/g,"&#39;");
}
function _resolveDispatchArg(raw, el, event){
  if(raw === "__EVENT__") return event;
  if(raw === "__THIS__") return el;
  if(raw === "__VALUE__") return el.value;
  if(typeof raw === "string" && raw.indexOf("__DATA__:") === 0) return el.dataset[raw.slice(9)];
  return raw;
}
function _dispatchDelegated(evtName, event){
  const attr = "data-" + evtName;
  let el = event.target.closest("[" + attr + "]");
  while(el){
    const fnName = el.getAttribute(attr);
    const fn = window[fnName];
    if(typeof fn === "function"){
      let args = [];
      const rawArgs = el.getAttribute(attr + "-args");
      if(rawArgs){
        try { args = JSON.parse(rawArgs).map(a => _resolveDispatchArg(a, el, event)); }
        catch(e){ console.warn("[dispatch] bad args for", fnName, e); }
      }
      fn.apply(el, args);
    } else {
      console.warn("[dispatch] missing handler:", fnName);
    }
    if(event.cancelBubble) break;
    el = el.parentElement ? el.parentElement.closest("[" + attr + "]") : null;
  }
}
["click","change","input","keydown"].forEach(function(evtName){
  document.addEventListener(evtName, function(event){ _dispatchDelegated(evtName, event); });
});
document.addEventListener("submit", function(event){ _dispatchDelegated("submit", event); });
for(const id of ["accountTermsConsent", "proTermsConsent"]){
  const consent = document.getElementById(id);
  consent?.addEventListener("change", () => {
    const error = document.getElementById(consent.getAttribute("aria-describedby"));
    if(error){ error.textContent = ""; error.hidden = true; }
  });
}

/* Small named wrappers for the onclick= patterns that chained multiple
 * calls or held real logic, instead of a single function call -- kept
 * as tiny, readable, individually-named functions rather than teaching
 * the generic dispatcher above a multi-call or expression syntax. */
function closeAccountModalThenPricing(){ closeModal("accountModal"); openPricingInfo(); }
function scrollAccountSection(id){
  const section = document.getElementById(id);
  section.scrollIntoView({block:"start"});
  section.focus({preventScroll:true});
}
function closeBoostModalThenPostModal(){ closeModal("boostModal"); openPostModal(); }
function closeProfileModalThenAdmin(){ closeModal("profileModal"); openAdmin(); }
function closeProfileModalThenBoostInfo(){ closeModal("profileModal"); openBoostInfo(); }
function closeProfileModalThenOpenListing(id){ closeModal("profileModal"); openListing(id); }
function closeProfileModalThenMessages(){ closeModal("profileModal"); openMessages(); }
function closeProfileModalThenPostModal(){ closeModal("profileModal"); openPostModal(); }
function closeProfileModalThenPricing(){ closeModal("profileModal"); openPricingInfo(); }
function scrollFavsThenCloseProfileModal(){ scrollFavs(); closeModal("profileModal"); }
function openMessagesPreventDefault(event){ if(event) event.preventDefault(); openMessages(); }
function openPostModalPreventDefault(event){ if(event) event.preventDefault(); openPostModal(); }
function openPricingInfoPreventDefault(event){ if(event) event.preventDefault(); openPricingInfo(); }
function openCookieConsentPreventDefault(event){
  if(event) event.preventDefault();
  // In the Android app, ads consent is held by Google's consent SDK (UMP):
  // "Cookie choices" reopens its privacy options so users can withdraw.
  if(window.__BST_ADMOB_PRIVACY__){ window.__BST_ADMOB_PRIVACY__(); return; }
  if(window.BstConsent) BstConsent.open();
}
function stopEventPropagation(event){ event.stopPropagation(); }
function selectInputText(event){ event.target.select(); }
function triggerAvatarFileInput(){
  const el = document.getElementById("avatarFileInput");
  if(el) el.click();
}
function handleInstallAppClick(){
  if(!(window.bstPromptInstall && bstPromptInstall())){
    showToast(state.lang==="fr"
      ? "Ouvrez le menu de votre navigateur puis « Ajouter à l'écran d'accueil »."
      : "Open your browser menu, then 'Add to Home Screen'.");
  }
}
function onSearchKeydown(event){
  if(event.key === "Enter") applySearch(event);
}
function initials(name, email){
  const base = (name || email || "?").trim();
  const parts = base.split(/\s+/).filter(Boolean);
  if(parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  return base.slice(0,2).toUpperCase();
}
// Contenu du cercle avatar : la vraie photo si l'utilisateur en a une
// (upload perso ou récupérée depuis Google/Apple), sinon ses initiales.
function avatarHTML(user){
  if(user && user.avatarUrl) return `<img src="${esc(user.avatarUrl)}" alt="">`;
  return esc(user ? user.avatar : "?");
}
// Recadre l'image choisie en carré et la réencode en JPEG côté client avant
// upload : évite les photos de plusieurs Mo et donne un avatar de taille
// cohérente partout sur le site.
function resizeImageToSquareJpeg(file, size){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode failed"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2, sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("toBlob failed")), "image/jpeg", 0.88);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
function blobToDataURL(blob){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}
// Gère le choix d'un fichier sur l'input de la photo de profil : recadrage,
// upload Supabase (ou data URL en mode démo local sans Supabase), puis
// rafraîchit l'avatar affiché partout (header + carte profil).
async function handleAvatarChange(input){
  const file = input.files && input.files[0];
  input.value = "";
  if(!file || !state.user) return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size < 1 || file.size > 5 * 1024 * 1024){
    showToast(state.lang==="fr" ? "Choisissez une image JPG, PNG ou WebP de 5 Mo maximum." : "Choose a JPG, PNG, or WebP image up to 5 MB.");
    return;
  }
  try {
    if(state.user.provider === "supabase" && !(window.SB && SB.enabled())) throw new Error("Profile service unavailable");
    const blob = await resizeImageToSquareJpeg(file, 512);
    if(window.SB && SB.enabled()){
      const url = await SB.uploadAvatar(blob);
      if(!url){
        showToast(state.lang==="fr" ? "Échec de l'envoi de la photo." : "Photo upload failed.");
        return;
      }
      const saved = await SB.upsertProfile({ avatar_url: url });
      if(!saved) throw new Error("Profile photo was not saved");
      state.user.avatarUrl = url;
    } else {
      const dataUrl = await blobToDataURL(blob);
      state.user.avatarUrl = dataUrl;
      const key = (state.user.email || "").toLowerCase();
      if(key) usersByEmail[key] = state.user;
    }
    persistState();
    renderProfile();
    render();
    showToast(state.lang==="fr" ? "Photo de profil mise à jour." : "Profile photo updated.");
  } catch(e){
    showToast(state.lang==="fr" ? "Échec de l'envoi de la photo." : "Photo upload failed.");
  }
}
function createUserProfile({name, email, accountType="personal", accountPlan="personal-free", businessName="", businessPhone="", businessWhatsapp="", businessWebsite="", businessLogo=""}){
  return {
    id:"user-" + Date.now(),
    name:name || email.split("@")[0] || "User",
    email,
    accountType,
    accountPlan,
    businessName,
    businessPhone,
    businessWhatsapp,
    businessWebsite,
    businessLogo,
    area:state.area || "SXM",
    avatar:initials(name, email),
    avatarUrl:null,
    memberSince:new Date().toISOString(),
    rating:5,
    reviews:0,
    subscriptionStatus:accountType === "business" ? "inactive" : "free",
    subscriptionStarted:null,
    subscriptionCurrentPeriodEnd:null,
    subscriptionCancelAtPeriodEnd:false,
    stripeCustomerId:null,
    paypalSubscriptionId:null,
    subscriptionProvider:null,
    role:"user",
    verifiedEmail:true,
    trusted:true
  };
}
function normalizeUser(user){
  if(!user) return null;
  return {
    ...createUserProfile({name:user.name || "", email:user.email || ""}),
    ...user,
    avatar:user.avatar || initials(user.name, user.email),
    avatarUrl:user.avatarUrl || null,
    memberSince:user.memberSince || new Date().toISOString(),
    rating:user.rating || 5,
    reviews:user.reviews || 0,
    role:user.role || "user",
    accountPlan:user.accountPlan || (user.accountType === "business" ? "pro-starter" : "personal-free"),
    subscriptionStatus:user.subscriptionStatus || (user.accountType === "business" ? "inactive" : "free"),
    subscriptionStarted:user.subscriptionStarted || null,
    subscriptionCurrentPeriodEnd:user.subscriptionCurrentPeriodEnd || null,
    subscriptionCancelAtPeriodEnd:!!user.subscriptionCancelAtPeriodEnd,
    stripeCustomerId:user.stripeCustomerId || null,
    paypalSubscriptionId:user.paypalSubscriptionId || null,
    subscriptionProvider:user.subscriptionProvider || null,
    proTrialStartedAt:user.proTrialStartedAt || null,
    verifiedEmail:user.verifiedEmail !== false,
    trusted:user.trusted !== false
  };
}
const ADMIN_EMAILS = new Set(["admin@local.test"]);
function isAdminUser(user=state.user){
  const email = (user?.email || "").toLowerCase();
  if(!user) return false;
  if(isLocalDevHost() && user.provider === "local" && ADMIN_EMAILS.has(email)) return true;
  // Production authorization comes solely from the database role. Do not
  // couple admin access to an email address shipped to every browser.
  return user.provider === "supabase" && user.role === "admin";
}
function titleFor(l){
  return (state.lang === "fr" ? l.tf : l.te) || l.t;
}
function descriptionFor(l){
  return state.lang === "en" && l.desce ? l.desce : l.desc;
}
const VEHICLE_CATS = new Set(["voit","scoot","locvoit","bat"]);
const VEHICLE_META = {
  1:{year:2021, km:18600, color:"Noir", fuel:"gas", transmission:"automatic", body:"Carrosserie propre, intérieur soigné, pneus en bon état.", mechanical:"Entretien régulier, climatisation froide, aucun voyant moteur.", docs:"Papiers disponibles, essai possible en journée."},
  3:{year:2017, km:0, color:"Blanc", fuel:"other", transmission:"other", body:"Coque propre, sellerie entretenue, équipement de sécurité à vérifier avec le vendeur.", mechanical:"Moteur entretenu, démarrage facile, révision recommandée avant longue sortie.", docs:"Documents disponibles sur demande, visite possible au port."},
  6:{year:2020, km:4200, color:"Vert", fuel:"gas", transmission:"automatic", body:"Carénage propre avec petites marques d'usage, coffre sous selle fonctionnel.", mechanical:"Démarre bien, freins récents, entretien fait localement.", docs:"Carte grise disponible, essai possible avec permis adapté."},
  10:{year:2019, km:62000, color:"Gris", fuel:"gas", transmission:"manual", body:"Intérieur propre, carrosserie en bon état général.", mechanical:"Vidange récente, pneus corrects, conduite souple.", docs:"Papiers à jour, disponible rapidement."},
  20:{year:2016, km:94000, color:"Blanc", fuel:"diesel", transmission:"manual", body:"Véhicule utilitaire avec traces normales de travail, cabine propre.", mechanical:"Moteur solide, entretien suivi, idéal chantier ou livraison.", docs:"Documents disponibles, visible sur rendez-vous."},
  25:{year:2022, km:0, color:"Gris", fuel:"other", transmission:"other", body:"Pont propre, sellerie extérieure correcte, rangement fonctionnel.", mechanical:"Moteur révisé, batterie entretenue, prêt pour visite.", docs:"Papiers disponibles, place au port à confirmer."},
  27:{year:2022, km:31500, color:"Blanc", fuel:"gas", transmission:"automatic", body:"Très bon état intérieur et extérieur, peinture propre.", mechanical:"Entretien suivi, climatisation OK, conduite fluide.", docs:"Carte grise disponible, essai possible."},
  34:{year:2022, km:38000, color:"Argent", fuel:"diesel", transmission:"automatic", body:"Présentation dealer, intérieur propre, carrosserie contrôlée.", mechanical:"Révision récente, garantie dealer selon conditions.", docs:"Dossier complet disponible chez le concessionnaire."},
  35:{year:2021, km:82, color:"Bleu", fuel:"gas", transmission:"automatic", body:"Jet ski très propre, selle et coque bien entretenues.", mechanical:"Moteur entretenu, rinçage après utilisation, prêt à l'eau.", docs:"Documents disponibles, démonstration possible sur rendez-vous."}
};
function isVehicleCategory(cat){
  return VEHICLE_CATS.has(cat);
}
function vehicleFuelOptions(){
  return [["gas",t().vehicleFuelGas],["diesel",t().vehicleFuelDiesel],["hybrid",t().vehicleFuelHybrid],["electric",t().vehicleFuelElectric],["other",t().vehicleFuelOther]];
}
function vehicleTransmissionOptions(){
  return [["automatic",t().vehicleTransmissionAuto],["manual",t().vehicleTransmissionManual],["other",t().vehicleFuelOther]];
}
function vehicleDataFor(l){
  return {...(VEHICLE_META[l.id] || {}), ...(l.vehicle || {})};
}
function userListingCount(){
  return L.filter(l=>l.ownerId && state.user && l.ownerId === state.user.id).length;
}
function activeUserListingCount(){
  return L.filter(l=>l.ownerId && state.user && l.ownerId === state.user.id && !l.sold && l.status !== "sold" && l.status !== "expired").length;
}
function monthlyUserListingCount(){
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  return L.filter(l=>{
    if(!l.ownerId || !state.user || l.ownerId !== state.user.id) return false;
    const created = l.createdAt ? new Date(l.createdAt).getTime() : Number(l.id) || 0;
    return created >= start && created < end;
  }).length;
}
function publicationUsageCountFor(user=state.user){
  return user?.accountType === "business" ? activeUserListingCount() : monthlyUserListingCount();
}
function publicationLimitMessage(limit, blocked=false){
  if(state.user?.accountType === "business"){
    return state.lang === "fr"
      ? `${blocked ? "Publication bloquée: " : "Limite atteinte: "}votre plan autorise ${limit} annonces actives.`
      : `${blocked ? "Publishing blocked: " : "Limit reached: "}your plan allows ${limit} active listings.`;
  }
  return state.lang === "fr"
    ? `${blocked ? "Publication bloquée: " : "Limite atteinte: "}le compte particulier autorise ${limit} annonces gratuites par mois.`
    : `${blocked ? "Publishing blocked: " : "Limit reached: "}a personal account allows ${limit} free listings per month.`;
}
function isOwnListing(l){
  return !!(state.user && l?.ownerId && l.ownerId === state.user.id);
}
function boostPlan(days){
  const plans = {
    3:{eur:5, usd:6, label:t().boost3Price},
    7:{eur:10, usd:11, label:t().boost7Price},
    14:{eur:18, usd:20, label:t().boost14Price}
  };
  return plans[days] || plans[7];
}
function hasActiveProSubscription(user = state.user){
  return user?.accountType === "business" && user?.subscriptionStatus === "active" &&
    (!user.subscriptionCurrentPeriodEnd || new Date(user.subscriptionCurrentPeriodEnd).getTime() > Date.now());
}
function isPaidPlan(plan){
  return plan && plan !== "personal-free" && plan !== "pro-trial";
}
const ACCOUNT_PLANS = {
  "pro-trial":{fr:"Essai Pro 45 jours",en:"45-day Pro trial",price:"Free",limit:20,includedBoosts:0},
  "personal-free":{fr:"Particulier",en:"Personal",price:"Gratuit",limit:5,includedBoosts:0},
  "pro-starter":{fr:"Pro Starter",en:"Pro Starter",price:"$9.99/month",limit:10,includedBoosts:1},
  "pro-business":{fr:"Pro Business",en:"Pro Business",price:"$59.00/month",limit:30,includedBoosts:2},
  "pro-premium":{fr:"Premium",en:"Premium",price:"$99.00/month",limit:75,includedBoosts:5},
  "pro-elite":{fr:"Elite",en:"Elite",price:"$149.00/month",limit:150,includedBoosts:10},
  "pro-unlimited":{fr:"Unlimited",en:"Unlimited",price:"$199.00/month",limit:Infinity,includedBoosts:20}
};
function accountPlan(plan){ return ACCOUNT_PLANS[plan] || ACCOUNT_PLANS["personal-free"]; }
// Plan prices are stored in one form; show them in the reader's language.
function planPriceLabel(plan){
  const price = accountPlan(plan).price;
  const amount = (price.match(/[\d.]+/) || [])[0];
  if(!amount) return state.lang === "fr" ? "Gratuit" : "Free";
  return state.lang === "fr" ? `${amount} $ / mois` : `$${amount} / month`;
}
function listingLimitFor(user=state.user){ return accountPlan(user?.accountPlan || "personal-free").limit; }
function includedBoostLimitFor(user=state.user){ return accountPlan(user?.accountPlan || "personal-free").includedBoosts || 0; }
function monthKey(value=new Date()){
  const d = value instanceof Date ? value : new Date(value);
  const valid = !Number.isNaN(d.getTime()) ? d : new Date();
  return `${valid.getFullYear()}-${String(valid.getMonth() + 1).padStart(2, "0")}`;
}
function listingBoostMonth(l){
  return l?.boost?.month || (l?.boost?.startedAt ? monthKey(l.boost.startedAt) : null);
}
function isIncludedAutoBoost(l){
  return !!(l?.boosted && l?.boost?.auto && l.boost.included);
}
function autoBoostUsedCountFor(user=state.user){
  if(!hasActiveProSubscription(user)) return 0;
  const currentMonth = monthKey();
  return L.filter(l=>
    l.ownerId === user.id &&
    isIncludedAutoBoost(l) &&
    listingBoostMonth(l) === currentMonth
  ).length;
}
function autoBoostEligibleListings(user=state.user){
  if(!hasActiveProSubscription(user)) return [];
  const currentMonth = monthKey();
  return L.filter(l=>
    l.ownerId === user.id &&
    !listingIsSold(l) &&
    l.status !== "expired" &&
    !l.boosted &&
    listingBoostMonth(l) !== currentMonth
  ).sort((a,b)=>new Date(b.createdAt || Number(b.id) || 0) - new Date(a.createdAt || Number(a.id) || 0));
}
function applyIncludedBoostToListing(l, user=state.user){
  l.boosted = true;
  l.feat = true;
  l.pro = true;
  l.boost = {
    days:30,
    eur:0,
    usd:0,
    paid:false,
    auto:true,
    included:true,
    month:monthKey(),
    plan:user?.accountPlan || "personal-free",
    startedAt:new Date().toISOString()
  };
  return l;
}
async function applyAutomaticIncludedBoosts({silent=false} = {}){
  if(!hasActiveProSubscription(state.user)) return 0;
  const limit = includedBoostLimitFor(state.user);
  if(!limit) return 0;
  const remaining = limit - autoBoostUsedCountFor(state.user);
  if(remaining <= 0) return 0;
  const selected = autoBoostEligibleListings(state.user).slice(0, remaining);
  if(!selected.length) return 0;
  let applied = 0;
  for(const listing of selected){
    let candidate = applyIncludedBoostToListing({...listing}, state.user);
    if(state.user.provider === "supabase"){
      if(!(window.SB && SB.enabled() && typeof SB.updateListing === "function")) continue;
      try {
        const updated = await SB.updateListing(candidate);
        if(!updated || !isIncludedAutoBoost(updated)) continue;
        candidate = updated;
      } catch(e){ continue; }
    }
    Object.assign(listing, candidate);
    const owned = userListings.find(item=>idKey(item.id) === idKey(listing.id));
    if(owned) Object.assign(owned, candidate);
    applied += 1;
  }
  if(!applied) return 0;
  persistState();
  if(!silent){
    showToast(state.lang === "fr"
      ? `${applied} boost${applied > 1 ? "s" : ""} inclus activé${applied > 1 ? "s" : ""} automatiquement.`
      : `${applied} included boost${applied > 1 ? "s" : ""} activated automatically.`);
  }
  return applied;
}
function planLabel(plan){
  const selected = accountPlan(plan);
  return selected[state.lang] || selected.fr;
}
function formatProfileDate(value){
  if(!value) return state.lang === "fr" ? "Non configuré" : "Not configured";
  const date = new Date(value);
  if(Number.isNaN(date.getTime())) return state.lang === "fr" ? "Non configuré" : "Not configured";
  return date.toLocaleDateString(state.lang === "fr" ? "fr-FR" : "en-US", {day:"2-digit", month:"short", year:"numeric"});
}
function hasComplimentaryOwnerPlan(user){
  return user?.role === "admin" && user.accountPlan === "pro-unlimited" && hasActiveProSubscription(user) &&
    !user.subscriptionCurrentPeriodEnd && !user.subscriptionProvider && !user.paypalSubscriptionId && !user.stripeCustomerId;
}
function subscriptionPeriodEndFor(user){
  if(hasComplimentaryOwnerPlan(user)) return null;
  if(user?.subscriptionCurrentPeriodEnd) return user.subscriptionCurrentPeriodEnd;
  if(!hasActiveProSubscription(user) || !user?.subscriptionStarted) return null;
  const started = new Date(user.subscriptionStarted);
  if(Number.isNaN(started.getTime())) return null;
  const end = new Date(started);
  end.setMonth(end.getMonth() + 1);
  return end.toISOString();
}
function subscriptionStatusLabel(user){
  if(user?.accountType !== "business") return state.lang === "fr" ? "Compte gratuit" : "Free account";
  if(user.subscriptionCancelAtPeriodEnd) return state.lang === "fr" ? "Annulation programmée" : "Cancellation scheduled";
  return hasActiveProSubscription(user) ? t().proActive : t().proInactive;
}
// Google Play requires Play Billing for digital goods sold in-app. Until the
// Android app has it, Pro plans and boosts are not sold there at all -- no
// purchase UI and no link out to the website (Play also forbids steering).
// Subscriptions bought elsewhere still apply to the account.
function isAndroidApp(){
  return !!(window.Capacitor && Capacitor.getPlatform && Capacitor.getPlatform() === "android");
}
if(isAndroidApp()) document.documentElement.classList.add("android-app");
// Inside either store app the page must not advertise app stores.
if(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) document.documentElement.classList.add("native-app");
// The iOS app has no ads or analytics, so it has no cookie choices to offer.
if(window.SXM && SXM.isIOS()) document.documentElement.classList.add("ios-app");
function androidPurchaseBlocked(){
  if(!isAndroidApp()) return false;
  showToast(state.lang === "fr" ? "Les boosts payants ne sont pas encore disponibles dans l'application Android." : "Paid boosts are not available in the Android app yet.");
  return true;
}
async function manageSubscription(){
  if(window.SXM && SXM.isIOS()) { SXM.manage(); return; }
  if(window.SXM && SXM.isAndroid()) { SXM.manage(); return; }
  const user = normalizeUser(state.user);
  if(!user) return;
  if(user.accountType !== "business"){
    closeModal("profileModal");
    openPricingInfo();
    return;
  }
  if(user.subscriptionProvider === "paypal" && user.paypalSubscriptionId && window.SB && SB.cancelPaypalSubscription){
    const result = await SB.cancelPaypalSubscription();
    if(result?.data){
      showToast(state.lang === "fr" ? "Abonnement PayPal annulé. L’accès Pro reste actif jusqu’à la fin de la période payée." : "PayPal subscription cancelled. Pro access remains until the paid period ends.");
      setTimeout(()=>location.reload(), 1200);
      return;
    }
  }
  if(user.stripeCustomerId && window.SB && SB.openBillingPortal){
    const portal = await SB.openBillingPortal();
    if(portal?.data?.url){ location.assign(portal.data.url); return; }
  }
  // Never leave a paying subscriber without a way to cancel.
  showToast(state.lang === "fr"
    ? "Portail indisponible. Pour annuler, écrivez à buyselltradesxm@gmail.com : nous annulons sous 24 h."
    : "Portal unavailable. To cancel, email buyselltradesxm@gmail.com and we will cancel within 24 hours.");
}
// Only ever shows facts this app can actually back: a Pro badge is tied to
// a real subscription_status check, and every account holder has a
// verified email by construction (mailer_autoconfirm is off, so login is
// impossible without confirming it). Star ratings, review/sale counts,
// "member since", "fast responder", and "phone verified" were previously
// invented here whenever a listing had no real data (no `reviews` table
// exists anywhere in the schema, and there is no phone-verification flow
// at all) -- fabricated trust signals shown identically for a brand-new
// account and an established one. Removed rather than backed with real
// data, since building an actual review system is a separate feature.
function sellerTrustHTML(l){
  if(!l.pro) return "";
  return `
    <div class="seller-trust">
      <div class="seller-trust-grid">
        <span>${t().profileVerified}</span>
        <span>${t().emailVerifiedShort}</span>
      </div>
    </div>`;
}

// Business showcases use the public listing catalogue; no private profile data is fetched.
let proTrialActivationPending = false;
function proTrialActive(user=state.user){
  return user?.accountPlan === "pro-trial" && hasActiveProSubscription(user);
}
async function activateProTrial(){
  if(!state.user){ requireAccount("profile"); return; }
  if(proTrialActivationPending) return;
  if(hasActiveProSubscription(state.user)){ closeModal("accountModal"); openProfile(); return; }
  const userId = state.user.id;
  proTrialActivationPending = true;
  try{
    const profile = window.SB && SB.enabled() ? await SB.upsertProfile({account_type:"business"}) : null;
    if(state.user?.id !== userId) return;
    if(!profile || profile.account_plan !== "pro-trial" || profile.subscription_status !== "active" ||
       !(new Date(profile.subscription_current_period_end).getTime() > Date.now())){
      showToast(state.lang === "fr" ? "Essai indisponible ou déjà utilisé. Votre accès n’a pas été modifié." : "Trial unavailable or already used. Your access has not been changed."); return;
    }
    await applySupabaseUser(await SB.currentUser());
    if(state.user?.id !== userId) return;
    closeModal("accountModal");closeModal("boostModal");
    openProfile();
    showToast(state.lang === "fr" ? "Votre essai Pro de 45 jours est activé." : "Your 45-day Pro trial is active.");
  }catch(e){showToast(state.lang === "fr" ? "Activation non confirmée. Réessayez." : "Activation not confirmed. Please retry.");}
  finally{proTrialActivationPending=false;}
}
function proTrialOfferHTML(user){
  const fr=state.lang === "fr";
  if(proTrialActive(user)){
    const days=Math.max(0,Math.ceil((new Date(user.subscriptionCurrentPeriodEnd)-Date.now())/86400000));
    return `<section class="pro-workspace"><span class="pro-eyebrow">${fr ? "ESSAI PRO GRATUIT" : "FREE PRO TRIAL"}</span><h3>${fr ? `${days} jours restants` : `${days} days remaining`}</h3><p>${fr ? "20 annonces actives, votre vitrine et les contacts clients. Aucune carte bancaire, aucun prélèvement automatique." : "20 active offers, your showcase and customer contacts. No card and no automatic charge."}</p></section>`;
  }
  if(hasActiveProSubscription(user) || user?.proTrialStartedAt) return "";
  return `<section class="pro-workspace"><h3>${fr ? "45 jours pour présenter votre entreprise" : "45 days to showcase your business"}</h3><p>${fr ? "Vitrine Pro et 20 annonces actives. Gratuit, sans carte bancaire." : "Pro showcase and 20 active offers. Free, no card required."}</p><button type="button" class="primary-btn" data-click="activateProTrial">${fr ? "Activer mon essai Pro gratuit" : "Start my free Pro trial"}</button></section>`;
}

function businessWorkspaceHTML(){
  if(state.user?.accountType !== "business") return "";
  const fr = state.lang === "fr";
  return `<section class="pro-workspace"><span class="pro-eyebrow">${fr ? "MON ENTREPRISE SUR SXM" : "MY BUSINESS ON SXM"}</span>
    <h3>${fr ? "Présentez ce que vous proposez" : "Show what you offer"}</h3>
    <p>${fr ? "Le Studio Pro a un formulaire pour chaque activité et publie plusieurs offres d'un coup. Les clients vous contactent directement." : "Studio Pro has a form for each activity and publishes several offers at once. Customers contact you directly."}</p>
    <button type="button" class="primary-btn" data-click="openProStudio">${fr ? "Ouvrir le Studio Pro" : "Open Studio Pro"}</button>
    <button type="button" class="pf-link" data-click="openBusinessPage" data-click-args='${dataArgs([state.user.id])}'>${fr ? "Voir ma vitrine publique" : "View my public showcase"}</button></section>`;
}
function businessListings(sellerId){
  return L.filter(l=>idKey(l.sellerId || l.ownerId) === idKey(sellerId) &&
    !listingIsSold(l) && (!l.status || ["active","reserved"].includes(l.status)));
}

function businessContactHTML(user){
  if(user.accountType !== "business") return "";
  const logo = user.businessLogo ? `<span>${state.lang==="fr" ? "Logo ajouté" : "Logo added"}</span>` : "";
  const phone = user.businessPhone ? `<span>${esc(user.businessPhone)}</span>` : "";
  const whatsapp = user.businessWhatsapp ? `<span>WhatsApp ${esc(user.businessWhatsapp)}</span>` : "";
  const safeWebsite = safeUrl(user.businessWebsite);
  const website = safeWebsite ? `<a href="${esc(safeWebsite)}" target="_blank" rel="noopener">${state.lang==="fr" ? "Site Internet" : "Website"}</a>` : "";
  const items = [logo, phone, whatsapp, website].filter(Boolean).join("");
  return items ? `<div class="business-contact">${items}</div>` : "";
}
function vehicleOptionLabel(options, value){
  return (options().find(([id])=>id === value) || [null, value || ""])[1];
}
function vehicleDetailsHTML(l){
  if(!usesVehicleFields(l.cat, l.sub || "")) return "";
  const v = vehicleDataFor(l);
  const specs = [
    [t().vehicleYearLabel, v.year],
    ...(l.cat === "locvoit" ? [] : [
      [t().vehicleKmLabel, v.km ? `${Number(v.km).toLocaleString(state.lang==="en"?"en-US":"fr-FR")} km` : ""],
      [t().vehicleColorLabel, v.color]
    ]),
    [t().vehicleFuelLabel, vehicleOptionLabel(vehicleFuelOptions, v.fuel)],
    [t().vehicleTransmissionLabel, vehicleOptionLabel(vehicleTransmissionOptions, v.transmission)]
  ].filter(([,value])=>value !== undefined && value !== null && value !== "");
  const sections = [
    [t().vehicleBodyTitle, v.body],
    [t().vehicleMechanicalTitle, v.mechanical],
    [t().vehicleDocsTitle, v.docs]
  ].filter(([,value])=>value);
  if(!specs.length && !sections.length) return "";
  return `
    <section class="vehicle-detail">
      <h3>${t().vehicleDetailsTitle}</h3>
      ${specs.length ? `<div class="vehicle-spec-grid">${specs.map(([label,value])=>`
        <div class="vehicle-spec"><span>${esc(label)}</span><b>${esc(value)}</b></div>
      `).join("")}</div>` : ""}
      ${sections.map(([label,value])=>`
        <div class="vehicle-section"><b>${esc(label)}</b><p>${esc(value)}</p></div>
      `).join("")}
    </section>`;
}
function mediaFor(l){
  // Grid/card thumbnail: prefer the small (~480px) thumb over the full
  // ~1600px photo — this is the main lever on photo egress at scale.
  // Falls back to the full photo for listings posted before thumbnails
  // existed (thumbPhotos shorter than/missing relative to photos).
  if(l.thumbPhotos?.[0]) return {img:l.thumbPhotos[0], alt:titleFor(l)};
  if(l.photos?.length) return {img:l.photos[0], alt:titleFor(l)};
  if(l.img) return {img:l.img, alt:l.alt || G[l.cat]?.alt || l.t};
  if(LISTING_PHOTOS[l.id]) return LISTING_PHOTOS[l.id];
  const choices = CATEGORY_PHOTOS[l.cat] || [G[l.cat] || G.all];
  return choices[Math.abs(Number(l.id) || 0) % choices.length];
}

// Card-sized image. Deliberately not listingGallery()[0]: for a listing with
// uploaded photos that is the full ~1600px file, which only the detail view
// needs. Example photos come from Unsplash at 900px and are asked for at
// card width instead.
const UNSPLASH_DETAIL_WIDTH = /^(https:\/\/images\.unsplash\.com\/[^?]+\?(?:[^#]*&)?w=)900\b/;
function cardMediaFor(l){
  const media = mediaFor(l);
  return {...media, img:String(media.img || "").replace(UNSPLASH_DETAIL_WIDTH, "$1480")};
}

function listingGallery(l){
  const main = mediaFor(l);
  const photos = [];
  const seen = new Set();
  const add = item=>{
    if(!item) return;
    const img = typeof item === "string" ? item : item.img;
    if(!img || seen.has(img)) return;
    seen.add(img);
    photos.push({img, alt:(typeof item === "string" ? titleFor(l) : item.alt) || titleFor(l)});
  };
  if(l.photos?.length){
    l.photos.forEach((src,i)=>add({img:src, alt:`${titleFor(l)} photo ${i+1}`}));
  } else {
    add(main);
    (CATEGORY_PHOTOS[l.cat] || [G[l.cat] || G.all]).forEach(add);
  }
  return photos.slice(0, Math.min(Math.max(l.pics || photos.length, 1), PRO_PHOTO_LIMIT));
}

function jsString(value){
  return JSON.stringify(String(value ?? "")).replace(/</g, "\\u003C");
}

// Outline icons for the listing detail actions (same shapes as the Android app).
const DETAIL_ICONS = (()=>{
  const svg = (d, extra = "")=>`<svg class="btn-icon${extra}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const heart = '<path d="M12 21 3 12C-2 5 7 1 12 7c5-6 14-2 9 5z"/>';
  return {
    share: svg('<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 11v9h14v-9"/>'),
    heart: svg(heart),
    heartOn: svg(heart.replace("<path", '<path fill="currentColor"'), " is-on"),
    pin: svg('<path d="M12 21.5S5 14.5 5 9.5a7 7 0 0 1 14 0c0 5-7 12-7 12z"/><circle cx="12" cy="9.5" r="2.5"/>')
  };
})();

// Full-screen photo: tap the detail photo; arrows, swipe or keyboard change photo; tap, ✕ or Escape close.
function openPhotoViewer(id){
  const l = L.find(x=>idKey(x.id)===idKey(id));
  const gallery = l ? listingGallery(l) : [];
  if(!gallery.length) return;
  const fr = state.lang === "fr";
  const current = document.getElementById(`mainPhoto-${id}`)?.getAttribute("src");
  let at = Math.max(0, gallery.findIndex(p=>p.img === current));
  const box = document.createElement("div");
  box.className = "photo-viewer";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", fr ? "Photo en grand" : "Full-screen photo");
  box.innerHTML = `<img alt=""><span class="pv-count"></span>
    <button type="button" class="pv-close" aria-label="${fr ? "Fermer" : "Close"}">✕</button>
    ${gallery.length > 1 ? `<button type="button" class="pv-prev" aria-label="${fr ? "Photo précédente" : "Previous photo"}">‹</button>
    <button type="button" class="pv-next" aria-label="${fr ? "Photo suivante" : "Next photo"}">›</button>` : ""}`;
  const img = box.querySelector("img"), count = box.querySelector(".pv-count");
  const show = ()=>{ img.src = gallery[at].img; img.alt = gallery[at].alt; count.textContent = gallery.length > 1 ? `${at + 1} / ${gallery.length}` : ""; };
  const step = d=>{ at = (at + d + gallery.length) % gallery.length; show(); };
  const close = ()=>{ box.remove(); document.removeEventListener("keydown", onKey, true); };
  const onKey = e=>{
    if(e.key === "Escape"){ e.stopPropagation(); e.preventDefault(); close(); }
    else if(e.key === "ArrowLeft") step(-1);
    else if(e.key === "ArrowRight") step(1);
  };
  let startX = null;
  box.addEventListener("touchstart", e=>{ startX = e.touches[0].clientX; }, {passive:true});
  box.addEventListener("touchend", e=>{
    const dx = startX === null ? 0 : e.changedTouches[0].clientX - startX;
    startX = null;
    if(Math.abs(dx) > 50 && gallery.length > 1){ step(dx < 0 ? 1 : -1); box.dataset.swiped = "1"; }
  });
  box.addEventListener("click", e=>{
    e.stopPropagation();
    if(box.dataset.swiped){ delete box.dataset.swiped; return; }
    const b = e.target.closest("button");
    if(b?.classList.contains("pv-prev")) step(-1);
    else if(b?.classList.contains("pv-next")) step(1);
    else close();
  });
  document.addEventListener("keydown", onKey, true);
  document.body.appendChild(box);
  show();
  box.querySelector(".pv-close").focus();
}

function setMainListingPhoto(id, src, alt, btn){
  const img = document.getElementById(`mainPhoto-${id}`);
  if(img){
    img.src = src;
    img.alt = alt || img.alt;
  }
  btn?.parentElement?.querySelectorAll(".gallery-thumb").forEach(item=>item.classList.remove("active"));
  btn?.classList.add("active");
}

// A listing price is written the way the page language writes money, like
// the Pro plans: "850 €" and "920 $" in French, "€850" and "$920" in English.
function listingMoney(n, cur){
  const fr = state.lang === "fr";
  const amount = Number(n || 0).toLocaleString(fr ? "fr-FR" : "en-US");
  const sign = cur === "eur" ? "€" : "$";
  return fr ? `${amount}\u00A0${sign}` : `${sign}${amount}`;
}

function priceHTML(l){
  if(l.salary) return `<span class="alt">${t().sort_recent?"":""}</span><span>${state.lang==="fr"?"Salaire à convenir":"Pay negotiable"}</span>`;
  // The currency comes from the listing's row, which the data API stores as
  // free text, and it ends up in a class name: only the two known values pass.
  const listingCur = l.cur==="eur" || l.cur==="usd" ? l.cur : (l.side==="fr" ? "eur" : "usd");
  const otherCur = listingCur==="eur" ? "usd" : "eur";
  const primary = listingMoney(l[listingCur], listingCur);
  const secondary = listingMoney(l[otherCur], otherCur);
  const dropLbl = state.lang==="en"?"price dropped":"prix en baisse";
  const drop = l.drop ? `<span class="drop" title="${dropLbl}" aria-label="${dropLbl}">&#8595;</span>` : "";
  return `<span class="amt cur-${listingCur}">${primary}</span><span class="alt cur-${otherCur}">≈ ${secondary}</span>${drop}`;
}

// Listings without a displayed positive price use the same request label in every category.
function hasNoStatedPrice(l){
  return postFieldProfile(l.cat, l.sub || "").price === false ||
    ![l.eur, l.usd].some(value => Number.isFinite(Number(value)) && Number(value) > 0);
}
function listingPriceHTML(l){
  if(!hasNoStatedPrice(l)){
    const unit = priceUnitFor(l.cat, l.sub, l.details?.f?.period);
    const weekly = l.cat === "locvoit" ? Number(l.details?.f?.week) : 0;
    const from = l.details?.tpl === "rentalbiz" ? `<small class="price-unit">${state.lang === "fr" ? "Dès" : "From"} </small>` : "";
    return from + priceHTML(l) + (unit ? `<small class="price-unit">/ ${state.lang === "fr" ? unit[0] : unit[1]}</small>` : "") +
      (weekly > 0 && Number.isFinite(weekly) ? `<small class="price-unit"> · ${listingMoney(weekly, l.cur === "eur" ? "eur" : "usd")} / ${state.lang === "fr" ? "semaine (7 jours)" : "week (7 days)"}</small>` : "");
  }
  // An agency's ad sells no single property, so it shows what it is instead of a price.
  const label = l.details?.tpl === "realbiz" ? (state.lang === "fr" ? "Agence immobilière" : "Real estate agency")
    : state.lang === "fr" ? "Prix sur demande" : "Price on Request";
  return `<span class="amt price-request">${label}</span>`;
}

function agoHTML(h){
  if(h === 0) return state.lang === "fr" ? "À l'instant" : "Just now";
  return h < 24 ? t().ago_h(h) : t().ago_d(Math.round(h/24));
}

function condLabel(id){ const c = CONDS.find(x=>x.id===id); return c ? c[state.lang] : ""; }
function sellerName(l){
  if(l?.sellerName) return l.sellerName;
  if(l.pro) return state.lang==="fr" ? "Vendeur Pro SXM" : "SXM Pro Seller";
  const names = ["Maya","Jules","Nadia","Chris","Ana","Kevin","Sarah","Jean"];
  return names[Math.abs(Number(l.id) || 0) % names.length];
}
// WhatsApp needs the full international number. SXM sellers often type it locally:
// French side 0690/0691 xx xx xx -> +590, Dutch side 7 digits or 721 xxx xxxx -> +1 721.
function whatsappNumber(phone){
  const raw = String(phone || "").trim();
  let d = raw.replace(/\D/g, "");
  if(!d) return "";
  if(raw.startsWith("+")) return d.length >= 8 ? d : "";
  if(d.startsWith("00")) return d.slice(2);
  if(/^0(69[01]|590)\d{6}$/.test(d)) return "590" + d.slice(1);
  if(/^\d{7}$/.test(d)) return "1721" + d;
  if(/^721\d{7}$/.test(d)) return "1" + d;
  return d.length >= 10 ? d : "";
}
// Display only: always show the island number with its country code, spaced:
// French side +590 690 11 10 04, Dutch side +1 721 542 1234 (local typing converted
// by whatsappNumber). Anything else (letters, other countries) is shown as typed.
function phoneDisplay(phone){
  const raw = String(phone || "").trim();
  if(!/^[+\d\s().-]+$/.test(raw)) return raw;
  const n = whatsappNumber(raw);
  if(/^590\d{9}$/.test(n)) return n.replace(/^(590)(\d{3})(\d{2})(\d{2})(\d{2})$/, "+$1 $2 $3 $4 $5");
  if(/^1721\d{7}$/.test(n)) return "+1 721 " + n.slice(4, 7) + " " + n.slice(7);
  return raw;
}
// The website of a business with a running Pro plan. Own listings follow the profile at once.
function sellerWebsite(l){
  if(!l?.pro) return "";
  return websiteUrl(isOwnListing(l) ? state.user.businessWebsite : l.sellerWebsite);
}
function sellerWebsiteHTML(l){
  const site = sellerWebsite(l);
  return site ? `<br><a class="seller-phone-link website-link" href="${esc(site)}" target="_blank" rel="noopener nofollow ugc">${state.lang === "fr" ? "Voir le site internet" : "Visit website"}</a>` : "";
}
function sellerPhoneHTML(l){
  const phone = String(l?.sellerPhone || "").trim();
  const dial = phone.replace(/[^\d+*#]/g, "");
  if(!dial) return "";
  const wa = whatsappNumber(phone);
  const hello = state.lang==="fr" ? `Bonjour, votre annonce « ${titleFor(l)} » est-elle toujours disponible ? ${shareUrlFor(l)}`
                                  : `Hi, is your listing "${titleFor(l)}" still available? ${shareUrlFor(l)}`;
  return `<br><a class="seller-phone-link" href="tel:${esc(dial)}">${esc(t().sellerPhoneContact)} : ${esc(phoneDisplay(phone))}</a>` +
    (wa ? `<br><a class="seller-phone-link whatsapp-link" href="https://wa.me/${wa}?text=${encodeURIComponent(hello)}" target="_blank" rel="noopener">WhatsApp ${state.lang==="fr" ? "le vendeur" : "the seller"}</a>` : "");
}
function listingUrl(id){
  const url = new URL(window.location.href);
  url.searchParams.delete("business");
  url.searchParams.set("listing", id);
  return url.toString();
}
// Share pages (s/<id>.html: photo + logo preview) are built every 6 h by
// scripts/build-listing-pages.js; a newer listing keeps the plain link.
function shareUrlFor(l){
  const age = Date.now() - Date.parse(l?.createdAt || l?.created_at || "");
  return age > 7 * 3600e3 ? `${location.origin}/s/${encodeURIComponent(l.id)}.html` : listingUrl(l.id);
}
function listingSharePayload(l){
  const title = titleFor(l);
  return {
    title:`${title} | Buy Sell Trade Sxm`,
    text:`${t().shareText}: ${title}`,
    url:shareUrlFor(l)
  };
}
function threadFor(id){
  const key = idKey(id);
  const l = L.find(x=>idKey(x.id)===key);
  if(!chatThreads[key]){
    chatThreads[key] = {
      seller:sellerName(l || {id}),
      updated:state.lang==="fr" ? "nouveau" : "new",
      messages:[
        {who:"seller", fr:"Bonjour, je réponds vite ici si vous avez une question.", en:"Hi, I reply quickly here if you have a question.", at:state.lang==="fr" ? "maintenant" : "now"}
      ]
    };
  }
  return chatThreads[key];
}

/* Rendu d'une bulle - partagé entre le rendu initial, l'envoi et le realtime. */
function bubbleRowHTML(m, sellerLabel){
  return `
    <div class="bubble ${m.who==="buyer" ? "me" : ""}">
      <small>${m.who==="buyer" ? esc(state.user?.name || "You") : esc(sellerLabel || "")} · ${esc(m.at || "")}</small>
      ${esc(m[state.lang] || m.en || m.fr || m.text || "")}
    </div>`;
}

/* Ligne DB `messages` -> bulle de chat, dans la forme attendue par l'UI. */
function sbMsgToBubble(m){
  const mine = state.user && m.sender_id === state.user.id;
  const at = new Date(m.created_at).toLocaleTimeString(
    state.lang==="fr" ? "fr-FR" : "en-US", { hour:"2-digit", minute:"2-digit" });
  return { who: mine ? "buyer" : "seller", fr:m.body, en:m.body, at, real:true, mid:m.id };
}

/* Charge l'historique réel d'une conversation depuis Supabase et rafraîchit le log. */
async function hydrateRealThread(id){
  if(!(window.SB && SB.enabled()) || !state.user || state.user.provider !== "supabase") return;
  const l = L.find(x=>idKey(x.id)===idKey(id));
  if(!l || !l.sellerId || l.sellerId === state.user.id) return;
  const userId = state.user.id;
  const inbox = await SB.fetchInbox();
  if(!inbox || state.user?.id !== userId) return;
  const conv = inbox.find(x => String(x.listingId) === String(id) && x.otherId === l.sellerId);
  const thread = threadFor(id);
  thread.real = true;
  thread.seller = sellerName(l);
  thread.messages = conv ? conv.messages.map(sbMsgToBubble) : [];
  const log = document.getElementById(`chatLog-${id}`);
  if(log){
    log.innerHTML = thread.messages.map(m => bubbleRowHTML(m, thread.seller)).join("");
    scrollChatToBottom(id);
  }
}

function chatHTML(id){
  const idParam = idKey(id);
  const l = L.find(x=>idKey(x.id)===idKey(id));
  if(l && !l.sellerId){
    return `
      <div class="chat-box">
        <div class="chat-head">
          <b>${t().quickMessage}</b>
        </div>
        <p class="chat-demo-notice">${state.lang==="fr"
          ? "Annonce d'exemple sans vendeur réel — la messagerie n'est pas disponible ici."
          : "Example listing with no real seller — messaging isn't available here."}</p>
      </div>`;
  }
  const thread = threadFor(id);
  const rows = thread.messages.map(m => bubbleRowHTML(m, thread.seller)).join("");
  return `
    <div class="chat-box">
      <div class="chat-head">
        <b>${t().quickMessage}</b>
        <small>${t().chatOnline}</small>
      </div>
      <div class="chat-log" id="chatLog-${id}">${rows}</div>
      ${chatSuggestionsHTML(id, thread)}
      <form class="chat-compose" data-submit="sendListingMessage" data-submit-args='${dataArgs([idParam, "__EVENT__"])}'>
        ${!state.user && state.lang === "fr" ? `<textarea id="chatInput-${id}" disabled rows="2" placeholder="${t().loginToChat}"></textarea>` : `<input id="chatInput-${id}" ${state.user ? "" : "disabled"} placeholder="${state.user ? t().chatPlaceholder : t().loginToChat}" value="${state.user ? esc(t().defaultMessage) : ""}">`}
        <button type="submit" ${state.user ? "" : "disabled"}>${t().chatSend}</button>
      </form>
      ${state.user && !hasActiveProSubscription(state.user) ? chatLimitHTML(id) : ""}
      <div class="chat-actions">
        <button type="button" class="chat-action" data-click="quickChatAction" data-click-args='${dataArgs([idParam, 'location'])}'>${t().chatLocation}</button>
        <button type="button" class="chat-action" data-click="quickChatAction" data-click-args='${dataArgs([idParam, 'offer'])}'>${t().chatOffer}</button>
        <button type="button" class="chat-action" data-click="quickChatAction" data-click-args='${dataArgs([idParam, 'report'])}'>${t().chatReport}</button>
        <button type="button" class="chat-action" data-click="quickChatAction" data-click-args='${dataArgs([idParam, 'block'])}'>${t().chatBlock}</button>
      </div>
    </div>`;
}

/* ---------------- RENDER: CARD ---------------- */
function cardHTML(l, pinned, idx){
  const idParam = idKey(l.id);
  const profile = postFieldProfile(l.cat, l.sub || "");
  const media = cardMediaFor(l);
  const photoCount = l.photos?.length || l.pics || 1;
  const status = l.sold ? t().sold : l.reserved ? t().reserved : "";
  const badges = [];
  if(l.wanted) badges.push(`<span class="badge wanted">${state.lang==="fr" ? "Recherche" : "Wanted"}</span>`);
  if(l.pro) badges.push(`<span class="badge pro">Pro</span>`);
  if(profile.urgent && l.urgent) badges.push(`<span class="badge urgent">${t().urgent}</span>`);
  if(l.boosted) badges.push(`<span class="badge boosted">${t().boostBadge}</span>`);
  if(!l.sellerId) badges.push(`<span class="badge demo">${state.lang==="fr" ? "Exemple" : "Example"}</span>`);
  const isFav = state.favs.has(idKey(l.id));
  return `
    <article ${homeTurnFor(l) ? `data-home-seller="${esc(idKey(l.sellerId))}" ` : ""}class="card ${profile.photos ? "" : "no-media"} ${listingIsSold(l) ? "is-sold" : ""}" ${pinned?`style="--i:${idx}"`:""} data-click="openListing" data-click-args='${dataArgs([idParam])}' tabindex="0" data-keydown="cardKey" data-keydown-args='${dataArgs(["__EVENT__", idParam])}'>
      ${pinned?`<span class="pin" aria-hidden="true"></span>`:""}
      ${String(l.sellerLogo || "").startsWith("https://szhaxlmronirhnntlwyb.supabase.co/storage/v1/object/public/") ? `<img class="card-seller-logo" src="${esc(l.sellerLogo)}" alt="${esc(l.businessName || "Pro")}" loading="lazy" title="${esc(l.businessName || "")}">` : ""}
      <span class="stripe ${esc(l.side)}" aria-hidden="true"></span>
      <button type="button" class="fav" aria-pressed="${isFav}"
        data-favorite-id="${esc(idParam)}"
        aria-label="${isFav ? (state.lang === "fr" ? "Retirer des favoris" : "Remove from favourites") : (state.lang === "fr" ? "Ajouter aux favoris" : "Add to favourites")}"
        data-click="toggleFav" data-click-args='${dataArgs([idParam, "__THIS__", "__EVENT__"])}'>${isFav?"&#9829;":"&#9825;"}</button>
      <button type="button" class="share-card" aria-label="${t().shareLabel}" title="${t().shareLabel}"
        data-click="shareListing" data-click-args='${dataArgs([idParam, "__EVENT__"])}'><span aria-hidden="true">&#8599;</span>${t().shareLabel}</button>
      ${isOwnListing(l) && !l.sold && !hasActiveProSubscription(state.user) ? `<button type="button" class="boost-card-action" data-click="openBoostCheckout" data-click-args='${dataArgs([idParam, "__EVENT__"])}' aria-label="${t().boostCta}">${t().boostCardCta}</button>` : ""}
      ${profile.photos ? `<div class="photo">
        <img src="${esc(media.img)}" alt="${esc(media.alt)}" loading="lazy">
        <span class="gallery"><span aria-hidden="true">&#9634;</span> ${photoCount}</span>
      </div>` : ""}
      ${status?`<div class="status-tag"><span>${status}</span></div>`:""}
      <div class="body">
        <div class="ttl">${esc(titleFor(l))}</div>
        <div class="price">${listingPriceHTML(l)}</div>
        <div class="badges">${badges.join("")}</div>
        <div class="meta">
          <span class="area">${listingLocationHTML([l.area, l.side === "fr" ? t().frSide : t().nlSide].filter(Boolean).join(" · "))}</span>
        </div>
        <div class="card-footer"><span>${agoHTML(l.ph)}</span>${profile.photos ? `<span aria-hidden="true">·</span><span class="card-photos" aria-label="${photoCount} photos">${photoCount}</span>` : ""}</div>
        ${homeTurnFor(l) ? businessMoreHTML(l) : ownerActionBarHTML(l)}
      </div>
    </article>`;
}

function cardKey(e, id){
  // Nested buttons own their keyboard activation; only the card opens details.
  if(!e.target.matches('.card')) return;
  if(e.key === "Enter" || e.key === " "){
    e.preventDefault();
    openListing(id);
  }
}

function mobileAdHTML(slot){
  return `
    <aside class="feed-ad" aria-label="${state.lang==="fr" ? "Publicité" : "Sponsored"}" data-ad-placement="feed" data-ad-feed-slot="${slot}"></aside>`;
}

/* ---------------- RENDER: FILTER + LOGIC ---------------- */
// Les annonces d'exemple (sans vendeur) remplissent le site au lancement. Elles
// sortent du fil des qu'il y a assez de vraies annonces actives.
const SAMPLE_RETIRE_AT = 20;
function demoListingsAllowed(){
  const nativeApp = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  return isLocalDevHost() && !nativeApp;
}
function samplesRetired(){
  let real = 0;
  for(const l of L){
    if(l.sellerId && !listingIsSold(l) && !listingIsExpired(l) && ++real >= SAMPLE_RETIRE_AT) return true;
  }
  return false;
}

// A Pro business that ticked several services is found under each of them.
function listedIn(l, cat, sub){
  const fits = (p)=>(cat === "all" || p.cat === cat) && (!sub || p.sub === sub);
  return fits(l) || !!(l.pro && l.details && typeof studioPlaces === "function" && studioPlaces(l).some(fits));
}
function passesFilters(l){
  // Never present a seed/demo listing as a real seller on the public site.
  // The Supabase filter below is the primary guard; this also covers the
  // static demo data when Supabase is unavailable or still loading.
  if(!demoListingsAllowed() && !l.sellerId) return false;
  if(!l.sellerId && !isOwnListing(l) && samplesRetired()) return false;
  // Sold listings leave the feed for everyone, the seller too (owner, 2026-12-21): the seller relists from
  // the profile's "My listings". Expired ones still show to their seller so they can renew them.
  if(listingIsSold(l)) return false;
  if(listingIsExpired(l) && !isOwnListing(l)) return false;
  if(l.sellerId && isBlockedUser(l.sellerId)) return false;
  if(!listedIn(l, state.cat, state.subcat)) return false;
  if(state.kind === "wanted" && !l.wanted) return false;
  if(state.kind === "offer" && l.wanted) return false;
  if(state.seller === "pro" && !l.pro) return false;
  if(state.seller === "user" && l.pro) return false;
  if(state.q){
    if(!listingMatchesQuery(l, state.q)) return false;
  }
  if(state.area && l.area!==state.area) return false;
  const pmin = parseFloat(document.getElementById("pmin").value);
  const pmax = parseFloat(document.getElementById("pmax").value);
  const val = state.cur==="eur" ? l.eur : l.usd;
  if(postFieldProfile(l.cat, l.sub || "").price){
    if(!isNaN(pmin) && val < pmin) return false;
    if(!isNaN(pmax) && val > pmax) return false;
  }
  return true;
}

// Home feed only (no category, search, filter or sort): a Pro business with several listings gets one card
// that takes turns through its listings, and a "See all" button to its page (owner, 2026-12-21).
const HOME_BUSINESS_MIN = 3, HOME_TURN_MS = 8000;
let homeBusinesses = new Map(); // seller id -> {count, order: listing ids in random order, at}
let homeCardTouchedAt = 0;
function shuffled(ids){
  const a = [...ids];
  for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function isHomeFeed(){
  return !(state.cat !== "all" || state.subcat || state.q || state.area || state.seller || state.kind || state.sort !== "recent" ||
    document.getElementById("pmin").value || document.getElementById("pmax").value);
}
// Fresh finds: random order, kept for the whole visit (owner 2026-12-22: no Pro or boost first until there are many Pro sellers).
const feedRank = new Map();
const feedRankOf = (l)=>{ const k = idKey(l.id); if(!feedRank.has(k)) feedRank.set(k, Math.random()); return feedRank.get(k); };
function setHomeBusinesses(list){
  const before = homeBusinesses;
  homeBusinesses = new Map();
  if(!isHomeFeed()) return;
  const groups = new Map();
  list.forEach(l=>{ if(l.pro && l.sellerId){ const k = idKey(l.sellerId); groups.set(k, [...(groups.get(k) || []), l]); } });
  groups.forEach((all, seller)=>{
    // The whole-business ad stays on the business page: its cars or homes take the turns here.
    const isPage = l=>["rentalbiz","realbiz"].includes(l.details?.tpl);
    const group = all.filter(l=>!isPage(l)), pageAds = all.filter(isPage).map(l=>idKey(l.id));
    if(group.length < HOME_BUSINESS_MIN) return;
    // Boosts paid for on top of the plan, and the visitor's saved listings, always keep their own card.
    const ids = group.filter(l=>!(l.boosted && !l.boost?.auto) && !state.favs.has(idKey(l.id))).map(l=>idKey(l.id));
    if(!ids.length) return;
    // A redraw keeps the car on screen; only a new visit or the timer changes it.
    // Listings added since then join the end of the turn, removed ones drop out.
    const old = before.get(seller), kept = (old?.order || []).filter(id=>ids.includes(id));
    const order = [...kept, ...shuffled(ids.filter(id=>!kept.includes(id)))];
    const at = old ? old.order.slice(0, old.at).filter(id=>ids.includes(id)).length : 0;
    homeBusinesses.set(seller, {count:group.length, pageAds, order, at:at % order.length});
  });
}
// The card sits where the business's first listing would be; the others are left out.
function onePerBusiness(list){
  const placed = new Set();
  return list.flatMap(l=>{
    const seller = idKey(l.sellerId), turn = l.pro ? homeBusinesses.get(seller) : null;
    if(!turn || !(turn.order.includes(idKey(l.id)) || turn.pageAds.includes(idKey(l.id)))) return [l];
    if(placed.has(seller)) return [];
    placed.add(seller);
    return [L.find(x=>idKey(x.id) === turn.order[turn.at]) || l];
  });
}
function homeTurnFor(l){
  const turn = l.pro ? homeBusinesses.get(idKey(l.sellerId)) : null;
  return turn && turn.order[turn.at] === idKey(l.id) ? turn : null;
}
function homeNextTurn(){
  if(document.hidden || document.querySelector(".modal.open") || Date.now() - homeCardTouchedAt < 5000 ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  homeBusinesses.forEach((turn, seller)=>{
    if(turn.order.length < 2) return;
    const cards = [...document.querySelectorAll("#board .card, #grid .card")].filter(c=>c.dataset.homeSeller === seller);
    const inUse = c=>(c.matches(":hover") && window.matchMedia("(hover: hover)").matches) || c.matches(":focus-visible") || c.querySelector(":focus-visible");
    if(!cards.length || cards.some(inUse)) return;
    const from = turn.order[turn.at];
    let order = turn.order, at = turn.at + 1;
    if(at >= order.length){ // everyone had a turn: new random order, never the same one twice in a row
      order = shuffled(order); at = 0;
      if(order[0] === from) order.push(order.shift());
    }
    const next = L.find(l=>idKey(l.id) === order[at]);
    if(!next) return;
    const swap = ()=>{
      // the page changed or the visitor took hold of the card while the photo loaded
      if(homeBusinesses.get(seller) !== turn || cards.some(c=>!c.isConnected || inUse(c)) || document.querySelector(".modal.open")) return;
      turn.order = order; turn.at = at;
      const slot = gridList.findIndex(l=>idKey(l.id) === from);
      if(slot >= 0) gridList[slot] = next;
      cards.forEach(c=>{
        const box = document.createElement("template");
        box.innerHTML = cardHTML(next, !!c.closest("#board"), Number(c.style.getPropertyValue("--i")) || 0).trim();
        box.content.firstElementChild.classList.add("card-turn");
        c.replaceWith(box.content);
      });
    };
    const photo = new Image(); // loaded first, so the card never flashes empty
    photo.onload = photo.onerror = swap;
    photo.src = cardMediaFor(next).img || "";
    if(!photo.src) swap();
  });
}
setInterval(homeNextTurn, HOME_TURN_MS);
document.addEventListener("pointerdown", e=>{ if(e.target.closest?.("[data-home-seller]")) homeCardTouchedAt = Date.now(); }, {passive:true});
// The button sits inside the card: without this the tap would open the listing too.
function openBusinessFromCard(sellerId, e){
  if(e) e.stopPropagation();
  openBusinessPage(sellerId);
}
function businessMoreHTML(l){
  const n = homeTurnFor(l)?.count;
  if(!n) return "";
  const fr = state.lang === "fr";
  const trade = typeof ppTrade === "function" ? ppTrade(businessListings(l.sellerId), true) : "";
  const word = ({rental:["voitures","cars"], dealer:["véhicules","vehicles"], estate:["biens","properties"]})[trade] || ["annonces","listings"];
  return `<button type="button" class="card-more" data-click="openBusinessFromCard" data-click-args='${dataArgs([l.sellerId, "__EVENT__"])}'>
    <small>${esc(l.businessName || sellerName(l))}</small>${fr ? `Voir les ${n} ${word[0]}` : `See all ${n} ${word[1]}`} &rsaquo;</button>`;
}

function normalizeQuery(text){
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Broad words only: "sofa" or "phone" here would find every listing of the category. The precise words
// come from the seller's text and its hidden keywords. Same tables and rules in the iOS and Android apps.
const wordSet = text=>new Set(text.split(" "));
const SEARCH_WORDS = {
  voit:"vehicle vehicles vehicule vehicules car cars voiture voitures auto autos",
  locvoit:"car cars voiture voitures",
  immo:"property real estate immobilier",
  elec:"electronics electronic electronique",
  meub:"furniture meuble meubles",
  menag:"appliance appliances electromenager",
  mode:"fashion mode",
  job:"job jobs emploi work travail hiring",
  serv:"service services",
  beauty:"beauty beaute",
  pets:"pets animaux",
  bat:"boat boats bateau bateaux nautique marine",
  gaming:"gaming",
  lois:"leisure loisirs",
  billet:"tickets billetterie",
  food:"food foods drinks alimentation boissons",
  dining:"restaurant restaurants bar bars nightlife sorties",
  tourism:"tour tours excursion excursions activity activities activite activites",
  transport:"taxi taxis transfer transfers transfert transferts shuttle navette",
  pro:"business gear materiel pro",
  "scooter-sale":"scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes",
  "motorbike-sale":"scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes",
  "motorbike-parts":"scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes",
  "scooter-mechanic":"scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes",
  "looking-work":"looking for work job cherche recherche emploi travail cv resume",
  cv:"looking for work job cherche recherche emploi travail cv resume",
  "bicycle-sale":"velo velos bicycle bicycles bike bikes ebike vtt",
  "bike-equipment":"velo velos bicycle bicycles bike bikes ebike vtt"
};
const RENT_WORDS = wordSet("rent rents rental rentals renting hire louer loue location locations loyer");
const SALE_WORDS = wordSet("sale vendre vente buy acheter achat");
const FILLER_WORDS = wordSet("a an the for in to of my de du des d la le les un une en pour");
const CAR_WORDS = wordSet("car cars auto autos automobile automobiles voiture voitures vehicle vehicles vehicule vehicules");
const ANY_CAR_WORDS = wordSet("used new occasion neuf neuve second hand");
const EXACT_WORDS = wordSet("car cars auto autos automobile automobiles voiture voitures vehicle vehicles vehicule vehicules moto motos motorcycle motorcycles scooter scooters boat boats bateau bateaux jetski nautique house");
const JOB_WORDS = wordSet("job jobs emploi emplois travail work hiring");
const SEEKER_WORDS = wordSet("looking seeking cherche recherche");
const CV_WORDS = wordSet("cv resume");
const SEEKER_SUBS = wordSet("looking-work cv");
const NOT_JOB_OFFERS = wordSet("paid-job-post training");
// Just "car", "boat" or "scooter": hide its parts, trailers and repairs.
const PLAIN_SEARCHES = [
  {words:CAR_WORDS, hide:wordSet("vehicle-trailers auto-parts car-accessories truck-parts mechanic auto-body-repair towing car-installations car-wash vehicle-import dealer-account")},
  {words:wordSet("boat boats bateau bateaux"), hide:wordSet("jet-ski-sale marine-trailer marine-parts marine-service")},
  {words:wordSet("scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes velo velos bicycle bicycles"), hide:wordSet("motorbike-parts helmets-gear scooter-mechanic")}
];
const PLAIN_HIDDEN_CATS = wordSet("serv tourism transport");
const RENTAL_EXTRA_SUBS = wordSet("rental-concierge rental-tour");
const isForRent = l=>l.cat === "locvoit" || /^(rent|vacation-rental|short-term|roommates|hotel-guesthouse|boat-rental)/.test(l.sub || "");
// Cars, boats and scooters to rent: shown only to someone who asks for a rental (owner, 2026-12-29). Homes show both.
const isRentalPost = l=>isForRent(l) && (l.cat === "locvoit" || l.cat === "bat") && !RENTAL_EXTRA_SUBS.has(l.sub);
const isForSale = l=>!isForRent(l) && /(^sale|-sale$|^dealer-inventory$|^new-)/.test(l.sub || "");

function searchAliases(l){
  return `${SEARCH_WORDS[l.cat] || ""} ${SEARCH_WORDS[l.sub] || ""} ${isForRent(l) ? "rent rental rentals location locations louer" : ""}`;
}

// "car" means a car to buy, "car rental" a car to rent: never both together (owner, 2026-12-29). Same for
// boats and motorbikes; "job" means companies hiring, "looking for work" or "cv" the job seekers.
function refineSearch(list, query, inRentals){
  const words = normalizeQuery(query).split(" ").filter(w=>w && !FILLER_WORDS.has(w));
  if(!words.length) return list;
  if(inRentals || words.some(w=>RENT_WORDS.has(w))) return list.filter(l=>!isForSale(l));
  const buying = words.some(w=>SALE_WORDS.has(w)), job = words.some(w=>JOB_WORDS.has(w));
  const seeker = words.some(w=>CV_WORDS.has(w)) || (job && words.some(w=>SEEKER_WORDS.has(w)));
  const onlyJob = words.every(w=>JOB_WORDS.has(w));
  const vehicle = PLAIN_SEARCHES.find(p=>words.some(w=>p.words.has(w)));
  const plain = vehicle && words.every(w=>vehicle.words.has(w) || SALE_WORDS.has(w) || ANY_CAR_WORDS.has(w));
  const kept = list.filter(l=>{
    if(seeker) return SEEKER_SUBS.has(l.sub);
    if(job && (SEEKER_SUBS.has(l.sub) || (onlyJob && (l.cat !== "job" || NOT_JOB_OFFERS.has(l.sub))))) return false;
    if(isForRent(l) && (buying || (l.cat !== "immo" && vehicle) || isRentalPost(l))) return false;
    return !(plain && (PLAIN_HIDDEN_CATS.has(l.cat) || vehicle.hide.has(l.sub)));
  });
  // Nothing left: the closest results, but never a rental, nor a spray "job" for someone who wants work.
  return kept.length ? kept : list.filter(l=>!isRentalPost(l) && (l.cat === "job" || !(seeker || onlyJob)));
}

function subcatText(l){
  const data = SUBCATS[l.cat];
  if(!data || !l.sub) return "";
  const item = data.groups.flatMap(group=>group.items).find(x=>x.id === l.sub);
  return item ? `${item.fr} ${item.en} ${item.id.replace(/-/g, " ")}` : l.sub.replace(/-/g, " ");
}

function listingSearchText(l){
  const vehicle = l.vehicle || {};
  return normalizeQuery([
    l.t,l.tf,l.te,l.desc,l.desce,l.kw,l.area,l.side,
    subcatText(l),searchAliases(l),
    vehicle.year,vehicle.color,vehicle.fuel,vehicle.transmission
  ].filter(Boolean).join(" "));
}

// French <-> English search words from search-words.json, the same file the iOS and Android apps read:
// "fridge" also finds "frigo". Until it loads (or if it fails) search works as before, untranslated.
let searchWordMap = null, searchPhrases = [];
function loadSearchWords(data){
  const skip = new Set(data.notAsTranslation || []), map = new Map();
  (data.groups || []).forEach(group=>group.forEach(word=>{
    const alts = map.get(word) || new Set();
    group.forEach(other=>{ if(other !== word && !skip.has(other)) alts.add(other); });
    map.set(word, alts);
  }));
  searchWordMap = map;
  searchPhrases = [...map.keys()].filter(k=>k.includes(" ")).sort((a, b)=>b.length - a.length);
}
fetch("search-words.json").then(r=>r.ok ? r.json() : null)
  .then(data=>{ if(data){ loadSearchWords(data); if(state.q) render(); } }).catch(()=>{});

// Query words, keeping known phrases ("washing machine") together so they translate as one.
function searchTerms(query){
  let q = ` ${normalizeQuery(query)} `;
  const terms = [];
  searchPhrases.forEach(phrase=>{ if(q.includes(` ${phrase} `)){ terms.push(phrase); q = q.split(` ${phrase} `).join(" "); } });
  const all = terms.concat(q.split(" ").filter(Boolean));
  // "the car", "sofa for sale": little words and "for sale" are not looked for in the listing.
  // "looking for work" keeps "work": refineSearch() puts the job seekers first.
  const job = all.some(w=>JOB_WORDS.has(w));
  const useful = all.filter(w=>!w.split(" ").every(x=>FILLER_WORDS.has(x) || SALE_WORDS.has(x) || (job && SEEKER_WORDS.has(x))));
  return useful.length ? useful : all;
}
function searchTranslations(word){
  const alts = searchWordMap?.get(word) || (word.length > 3 && /[sx]$/.test(word) && searchWordMap?.get(word.slice(0, -1)));
  return alts ? [...alts] : [];
}

function listingMatchesQuery(l, query){
  const words = searchTerms(query);
  if(!words.length) return true;
  const hay = listingSearchText(l);
  // Translations only look at the seller's own words, not category names ("house" must not find
  // every "Maison & meubles" listing through "maison").
  const padded = ` ${normalizeQuery([l.t, l.tf, l.te, l.desc, l.desce, l.kw].filter(Boolean).join(" "))} `;
  const tokens = new Set(hay.split(" ").filter(Boolean));
  // A translation must be a whole word (plural allowed), so "ac" never matches "achat".
  const hasWord = w=>padded.includes(` ${w} `) || padded.includes(` ${w}s `) || padded.includes(` ${w}x `);
  // A word counts from its start only: "table" must not find "comfortable". One or two letters
  // ("ac", "tv") must be the whole word, or be followed by a number ("ps" finds "ps5").
  const startsWord = w=>w.length < 3 ? new RegExp(`(^| )${w}\\d*( |$)`).test(hay) : ` ${hay}`.includes(` ${w}`);
  return words.every(word=>(EXACT_WORDS.has(word) ? tokens.has(word) : startsWord(word)) ||
    searchTranslations(word).some(hasWord));
}

function sortList(arr){
  const key = state.cur==="eur" ? "eur" : "usd";
  const a = [...arr];
  const sortablePrice = (listing, fallback)=>postFieldProfile(listing.cat, listing.sub || "").price && !hasNoStatedPrice(listing) ? listing[key] : fallback;
  // Same rule as the apps: boosted (paid or included with Pro) first, then everything by date.
  if(isHomeFeed()) a.sort((x,y)=>feedRankOf(x)-feedRankOf(y));
  else if(state.sort==="recent") a.sort((x,y)=>(!!y.boosted - !!x.boosted) || x.ph-y.ph);
  else if(state.sort==="pxup") a.sort((x,y)=>sortablePrice(x,1e12)-sortablePrice(y,1e12));
  else if(state.sort==="pxdn") a.sort((x,y)=>sortablePrice(y,-1)-sortablePrice(x,-1));
  else if(state.sort==="near") a.sort((x,y)=>x.area.localeCompare(y.area));
  return a;
}

function categoryGuideHTML(){
  const title = state.lang === "fr" ? "Commencez par une catégorie" : "Start with a category";
  const text = state.lang === "fr" ? "Les vendeurs arrivent bientôt. Explorez les catégories pour voir ce qui pourra être publié ici." : "Sellers are joining soon. Explore the categories to see what can be posted here.";
  const cta = state.lang === "fr" ? "Parcourir" : "Browse";
  const visibleCats = CATS.filter(c=>c.id !== "all" && !adminCategoryStatus[c.id]?.hidden);
  return `<section class="category-guide" aria-labelledby="categoryGuideTitle"><div class="category-guide-copy"><h3 id="categoryGuideTitle">${title}</h3><p>${text}</p></div><div class="category-guide-grid">${visibleCats.map(c=>`<button type="button" class="category-guide-tile" data-click="filterByCategory" data-click-args='${dataArgs([c.id])}' aria-label="${esc(cta + ': ' + c[state.lang])}"><img src="${esc(G[c.id].img.replace(UNSPLASH_DETAIL_WIDTH, "$1480"))}" alt="${esc(c[state.lang])}" loading="lazy"><span>${esc(c[state.lang])}</span></button>`).join("")}</div></section>`;
}

// The grid draws GRID_PAGE cards and waits: the next page only appears when
// the visitor scrolls near the end, so a render costs the same with 40
// listings or 4,000. gridShown survives re-renders and only resets when the
// search or filters change.
// Website: no button, every listing is drawn. The apps keep the 12-at-a-time page.
const GRID_PAGE = document.documentElement.classList.contains("native-app") ? 12 : 1e6;
let gridList = [];
let gridShown = GRID_PAGE;
let gridFilterKey = "";

function gridCardsHTML(from, to){
  // One ad slot every FEED_AD_INTERVAL listings -- deliberately not every
  // listing (Google AdSense's ad-density policy can get a whole account
  // suspended for pages that read as mostly ads), but tight enough to
  // maximize impressions within that limit.
  // Order (owner, 2026-12-03): 2 posts, the Google box (content-2), 2 posts, then the
  // first feed box (Majesty's sponsor reel claims it), then a feed box every 3 posts.
  const FEED_AD_INTERVAL = 3, GOOGLE_AFTER = 2, FIRST_FEED_AFTER = 4;
  let html = "";
  for(let idx = from; idx < to; idx++){
    html += cardHTML(gridList[idx], false);
    const n = idx + 1;
    if(n === GOOGLE_AFTER && n < gridList.length){
      html += `<aside class="feed-ad content-ad" aria-label="${state.lang==="fr" ? "Publicité" : "Sponsored"}" data-ad-placement="content-2"></aside>`;
    } else if((n === 6 || n === 12) && n < gridList.length){
      // phones only (CSS hides it from 1024px, where the side columns show): the side ads as a card
      html += `<aside class="feed-ad rail-feed" aria-label="${state.lang==="fr" ? "Publicité" : "Sponsored"}" data-ad-placement="rail-feed" data-rail-index="${n === 6 ? 0 : 1}"></aside>`;
    } else if(n < FIRST_FEED_AFTER || (n - FIRST_FEED_AFTER) % FEED_AD_INTERVAL !== 0){
      continue;
    } else if(n === 16 && n < gridList.length){
      html += `<aside class="feed-ad content-ad" aria-label="Triple R Bar &amp; Restaurant" data-ad-placement="restaurant" data-ad-feed-slot="restaurant-after-16"></aside>`;
    } else if(n < gridList.length){
      html += mobileAdHTML("feed-after-" + (idx + 1));
    }
  }
  return html;
}

function gridMoreHTML(){
  if(gridShown >= gridList.length) return "";
  // No button (owner, 2026-12-14): an empty marker; the next page is drawn as the visitor scrolls near it.
  return `<div id="gridMore" aria-hidden="true"></div>`;
}
// A scroll listener rather than an observer: under the apps' native feed the web grid never
// scrolls, so it stays at one page instead of drawing every listing out of sight.
document.addEventListener("scroll", ()=>{
  const more = document.getElementById("gridMore");
  if(more && more.getBoundingClientRect().top < innerHeight + 900) showMoreListings();
}, {passive:true, capture:true});

function showMoreListings(){
  if(gridShown >= gridList.length) return;
  const from = gridShown;
  gridShown = Math.min(gridList.length, gridShown + GRID_PAGE);
  const more = document.getElementById("gridMore");
  if(more) more.remove();
  document.getElementById("grid").insertAdjacentHTML("beforeend", gridCardsHTML(from, gridShown) + gridMoreHTML());
}

/* ---------------- FEATURED BOARD ----------------
 * A row that scrolls sideways, in a random order that is new on every visit
 * (owner, 2026-12-21). Every BOARD_STEP_MS it shows a new random mix in place;
 * it never slides by itself, and stays as it is once the visitor has scrolled it.
 * It holds still while someone is using it (mouse over it, finger on it,
 * keyboard focus inside), while a window is open over the page, while the
 * board is off screen or the tab is hidden, and for visitors whose device
 * asks for less motion. The pause button stops it for good. */
const BOARD_STEP_MS = 8000;
const BOARD_RESUME_AFTER_TOUCH_MS = 4000;
const boardLessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let boardTimer = null;
let boardPaused = false;   // the visitor pressed pause
let boardHeld = false;     // mouse or keyboard focus is on the board
let boardTouchedAt = 0;
let boardOnScreen = true;
let boardRank = new Map(); // card -> random place in the row, kept while the page redraws
let boardRow = [];         // the cards now in the row, in order

const boardKey = (l)=>homeTurnFor(l) ? "seller:" + idKey(l.sellerId) : idKey(l.id);
// Boosts paid for on top of a plan stay in front; everything else is mixed.
function drawBoard(matches = L.filter(passesFilters)){
  const board = document.getElementById("board");
  const feat = onePerBusiness(matches.filter(l => l.boosted || l.feat));
  feat.forEach(l=>{ if(!boardRank.has(boardKey(l))) boardRank.set(boardKey(l), Math.random()); });
  const paid = (l)=>l.boosted && !l.boost?.auto ? 1 : 0;
  feat.sort((a, b)=>paid(b) - paid(a) || boardRank.get(boardKey(a)) - boardRank.get(boardKey(b)));
  board.innerHTML = feat.map((l,i)=>cardHTML(l,true,i)).join("") ||
    `<p style="padding:24px;color:var(--mute)">${t().noneB}</p>`;
  document.getElementById("boardTally").textContent =
    feat.length ? `${feat.length} · ${t().onIsland}` : "";
  boardRow = feat.map(boardKey);
}
function boardShuffle(){
  const board = document.getElementById("board");
  const cards = [...board.querySelectorAll(".card")];
  if(board.scrollLeft > 4 || board.scrollWidth - board.clientWidth <= 4) return;
  // The cards on screen now go to the back, so the next mix shows other posts.
  const seen = cards.filter(c=>c.offsetLeft - cards[0].offsetLeft < board.clientWidth).length;
  boardRank = new Map(boardRow.map((k, i)=>[k, Math.random() + (i < seen ? 1 : 0)]));
  drawBoard();
  board.querySelectorAll(".card").forEach(c=>c.classList.add("card-turn"));
}

function boardStep(dir){
  const board = document.getElementById("board");
  const card = board.querySelector(".card");
  if(!card) return;
  const max = board.scrollWidth - board.clientWidth;
  if(max <= 4) return;
  const step = card.offsetWidth + (parseFloat(getComputedStyle(board).columnGap) || 0);
  const at = board.scrollLeft;
  let left = at + dir * step;
  if(dir > 0 && at >= max - 4) left = 0;
  if(dir < 0 && at <= 4) left = max;
  board.scrollTo({left:Math.max(0, Math.min(max, left)), behavior:boardLessMotion.matches ? "auto" : "smooth"});
}

function boardTick(){
  if(boardPaused || boardHeld || !boardOnScreen || document.hidden || boardLessMotion.matches) return;
  if(Date.now() - boardTouchedAt < BOARD_RESUME_AFTER_TOUCH_MS) return;
  if(document.querySelector(".modal.open")) return;
  boardShuffle();
}

function restartBoardTimer(){
  clearInterval(boardTimer);
  boardTimer = setInterval(boardTick, BOARD_STEP_MS);
}

// An arrow press also restarts the wait, so the board does not move again
// a moment after the visitor chose where to look.
function boardPrev(){ boardStep(-1); restartBoardTimer(); }
function boardNext(){ boardStep(1); restartBoardTimer(); }

function toggleBoardAuto(){
  boardPaused = !boardPaused;
  syncBoardNav();
}

// Called on every render: the controls only make sense when the cards do
// not all fit, and their labels follow the language.
function syncBoardNav(){
  const board = document.getElementById("board");
  const nav = document.getElementById("boardNav");
  if(!board || !nav) return;
  const fr = state.lang === "fr";
  nav.hidden = !(board.querySelector(".card") && board.scrollWidth - board.clientWidth > 4);
  document.getElementById("boardPrev").hidden = nav.hidden;
  document.getElementById("boardNext").hidden = nav.hidden;
  const pause = document.getElementById("boardPause");
  pause.hidden = boardLessMotion.matches;
  pause.setAttribute("aria-pressed", String(boardPaused));
  pause.setAttribute("aria-label", boardPaused
    ? (fr ? "Relancer le changement d'annonces" : "Resume changing listings")
    : (fr ? "Arrêter le changement d'annonces" : "Stop changing listings"));
  document.getElementById("boardPrev").setAttribute("aria-label", fr ? "Annonces précédentes" : "Previous listings");
  document.getElementById("boardNext").setAttribute("aria-label", fr ? "Annonces suivantes" : "Next listings");
}

(function startBoardCarousel(){
  const board = document.getElementById("board");
  if(!board) return;
  board.addEventListener("pointerenter", e=>{ if(e.pointerType === "mouse") boardHeld = true; });
  board.addEventListener("pointerleave", e=>{ if(e.pointerType === "mouse") boardHeld = false; });
  board.addEventListener("focusin", ()=>{ boardHeld = true; });
  board.addEventListener("focusout", ()=>{ boardHeld = false; });
  ["touchstart","touchmove","touchend","wheel"].forEach(type=>
    board.addEventListener(type, ()=>{ boardTouchedAt = Date.now(); }, {passive:true}));
  if("IntersectionObserver" in window){
    new IntersectionObserver(entries=>{ boardOnScreen = entries[entries.length - 1].isIntersecting; }).observe(board);
  }
  window.addEventListener("resize", syncBoardNav);
  boardLessMotion.addEventListener("change", syncBoardNav);
  restartBoardTimer();
})();

function render(){
  document.querySelectorAll("[data-market-category]").forEach(b=>b.setAttribute("aria-pressed", String(b.dataset.marketCategory === state.cat)));
  restoreListingsIfNeeded();
  // featured board
  const found = L.filter(passesFilters);
  const matches = state.q ? refineSearch(found, state.q, state.cat === "locvoit" || rentalSearch) : found;
  setHomeBusinesses(matches);
  drawBoard(matches);
  syncBoardNav();

  // main grid
  renderSellerTabs();
  gridList = onePerBusiness(sortList(matches));
  const filterKey = JSON.stringify([state.cat, state.subcat, state.seller, state.kind, state.q, state.area, state.sort, state.cur,
    document.getElementById("pmin").value, document.getElementById("pmax").value]);
  if(filterKey !== gridFilterKey){
    gridFilterKey = filterKey;
    gridShown = GRID_PAGE;
  }
  gridShown = Math.max(GRID_PAGE, Math.min(gridShown, gridList.length));
  const grid = document.getElementById("grid");
  const showroom = typeof showroomActive === "function" && showroomActive();
  const showroomEntry = typeof showroomEntryHTML === "function" && state.cat === "voit" && !state.subcat ? showroomEntryHTML() : "";
  grid.className = "grid" + (showroom ? " showroom" : state.view==="list" ? " list" : "");
  const agencyEntry = typeof agencyEntryHTML === "function" ? agencyEntryHTML(state.cat) : "";
  grid.innerHTML = showroom ? agencyEntry + showroomHTML(gridList) : gridList.length
    ? agencyEntry + showroomEntry + gridCardsHTML(0, Math.min(gridShown, gridList.length)) + gridMoreHTML()
    : `<div class="no-results"><b>${t().noneT}</b>${state.q && found.some(isRentalPost) ? rentalsButtonHTML(found.filter(isRentalPost)) : t().noneB}</div>${L.length ? "" : categoryGuideHTML()}`;
  window.SearchAlerts?.renderCta?.(gridList.length);

  document.getElementById("count").innerHTML =
    `${t().results(matches.length)} <small>${state.cat==="all" ? "" : "· " + CATS.find(c=>c.id===state.cat)[state.lang]}</small>`;

  document.getElementById("favCount").textContent = state.favs.size;
  setUnreadMessageCount(unreadMessageCount);
  const headerAvatarEl = document.getElementById("profileInitials");
  if(state.user && state.user.avatarUrl){
    headerAvatarEl.style.backgroundImage = `url('${state.user.avatarUrl}')`;
    headerAvatarEl.textContent = "";
  } else {
    headerAvatarEl.style.backgroundImage = "";
    headerAvatarEl.textContent = state.user ? state.user.avatar : "?";
  }
  const profileLabel = state.user ? t().profileLabel : t().loginLabel;
  const profileBtnLabel = document.getElementById("profileBtnLabel");
  const mobileProfileLabel = document.getElementById("mobileProfileLabel");
  if(profileBtnLabel) profileBtnLabel.textContent = profileLabel;
  if(mobileProfileLabel) mobileProfileLabel.textContent = profileLabel;
  // Icon-only header buttons: the visually hidden label doubles as the tooltip.
  document.querySelectorAll(".bar-actions .icon-btn").forEach(btn=>{
    const label = btn.querySelector(".label")?.textContent.trim();
    if(label) btn.title = label;
  });
  const mobileProfileBtn = document.getElementById("mobileProfileBtn");
  if(mobileProfileBtn){
    mobileProfileBtn.classList.toggle("is-auth", !!state.user);
    mobileProfileBtn.setAttribute("aria-label", profileLabel);
  }
  document.getElementById("profileBtn").classList.toggle("on", !!state.user);
  document.getElementById("favBtn").classList.toggle("on", state.favs.size>0);
  const activeCount = activeFilterTotal();
  document.getElementById("activeFilterCount").textContent = activeCount ? t().activeFilters(activeCount) : "";
  seedListingExpiryNotifications();
  refreshNotifBadge();
  
  renderSavedSearches();
}

/* ---------------- INTERACTIONS ---------------- */
// Only rentals match: say so and keep them one tap away.
function rentalsButtonHTML(rentals){
  const fr = state.lang === "fr", cars = rentals.every(l=>l.sub === "rental-car" || l.sub === "rental-vip");
  return `${fr ? "Personne n'en vend pour le moment." : "Nobody is selling this right now."}<br><button class="grid-more" type="button" style="margin-top:16px" data-click="searchRentals">${
    cars ? (fr ? "Voir les voitures à louer" : "See cars to rent") : (fr ? "Voir les locations" : "See rentals")}</button>`;
}
function searchRentals(){
  document.getElementById("q").value = `${state.q} ${state.lang === "fr" ? "location" : "rental"}`;
  applySearch();
}
let rentalSearch = false; // searched from the car rentals category
function applySearch(e){
  if(e){
    e.preventDefault();
    e.stopPropagation();
  }
  restoreListingsIfNeeded();
  const q = document.getElementById("q").value.trim();
  rentalSearch = state.cat === "locvoit" || (rentalSearch && q === state.q);
  state.q = q;
  state.area = document.getElementById("area").value;
  state.cat = "all";
  state.subcat = "";
  state.sides.clear();
  state.conds.clear();
  state.sellerType = "all";
  state.availability = "all";
  state.handover = "all";
  state.features.clear();
  buildCats();
  buildFilters();
  render();
  if(!L.length){
    restoreListingsIfNeeded();
    render();
  }
  // On a phone the results sit below the banner and categories: show them.
  if(state.q) requestAnimationFrame(()=>{
    document.getElementById("q")?.blur();
    const toResults = ()=>document.querySelector(".results-head")?.scrollIntoView({behavior:"smooth", block:"start"});
    toResults();
    // Ads above the results can load during the scroll and push them down: go there once more,
    // unless the visitor has started to scroll or tap.
    const stop = new AbortController();
    const timer = setTimeout(()=>{ stop.abort(); toResults(); }, 900);
    ["wheel","touchstart","pointerdown","keydown"].forEach(ev=>addEventListener(ev, ()=>{ clearTimeout(timer); stop.abort(); }, {passive:true, signal:stop.signal}));
  });
  return false;
}
// Emptying the box brings every listing back at once, without pressing Enter.
document.getElementById("q")?.addEventListener("input", e=>{ if(!e.target.value.trim() && state.q) applySearch(); });
function applyFilterSearch(){
  toggleFilters(false);
  state.sides.clear();
  state.conds.clear();
  state.sellerType = "all";
  state.availability = "all";
  state.handover = "all";
  state.features.clear();
  document.getElementById("browse").scrollIntoView({behavior:"smooth", block:"start"});
}
function setCurrency(c){
  state.cur = c;
  document.getElementById("cur-eur").setAttribute("aria-pressed", c==="eur");
  document.getElementById("cur-usd").setAttribute("aria-pressed", c==="usd");
  document.getElementById("curPrefix").textContent = t().priceIn(c);
  render();
  persistState();
}
function setSort(v){ state.sort = v; render(); }
// "All / Individuals / Pro" with live counts for the current search (like Cyphoma's tabs).
function renderSellerTabs(){
  const box = document.getElementById("sellerTabs");
  if(!box) return;
  const kept = state.seller || "";
  state.seller = "";
  const base = L.filter(passesFilters);
  state.seller = kept;
  const pro = base.filter(l=>l.pro).length;
  const fr = state.lang === "fr";
  const tabs = [["", fr ? "Toutes" : "All", base.length], ["user", fr ? "Particuliers" : "Individuals", base.length - pro], ["pro", "Pro", pro]];
  const keptKind = state.kind || "";
  state.kind = ""; state.seller = kept;
  const all = L.filter(passesFilters);
  state.kind = keptKind;
  const wanted = all.filter(l=>l.wanted).length;
  const kinds = [["offer", fr ? "Offres" : "Offers", all.length - wanted], ["wanted", fr ? "Recherches" : "Wanted", wanted]];
  // Offers / Wanted tabs only appear once "Wanted" ads exist (no post form choice for now, like the iPhone app).
  box.innerHTML = tabs.map(([v, label, n])=>`<button type="button" class="seller-tab" aria-pressed="${kept === v}" data-click="setSellerType" data-click-args='${dataArgs([v])}'>${esc(label)} <span>(${n})</span></button>`).join("") +
    (wanted ? `<span class="seller-tabs-gap" aria-hidden="true"></span>` +
    kinds.map(([v, label, n])=>`<button type="button" class="seller-tab" aria-pressed="${keptKind === v}" data-click="setListingKind" data-click-args='${dataArgs([v])}'>${esc(label)} <span>(${n})</span></button>`).join("") : "");
}
function setListingKind(v){ state.kind = state.kind === v ? "" : v; render(); }
function setSellerType(v){ state.seller = v; render(); }
function setView(v){
  state.view = v;
  document.getElementById("v-grid").setAttribute("aria-pressed", v==="grid");
  document.getElementById("v-list").setAttribute("aria-pressed", v==="list");
  render();
}
function toggleMarketCategories(){
  const panel = document.getElementById("marketAllCategories");
  panel.hidden = !panel.hidden;
  document.getElementById("marketMore").setAttribute("aria-expanded", String(!panel.hidden));
}
function chooseMarketCategory(id){
  const category = state.cat === id ? "all" : id;
  setCat(category, document.querySelector(`#catrail [data-click-args='${JSON.stringify([category,"__THIS__"])}']`));
  document.getElementById("marketAllCategories").hidden = true;
  document.getElementById("marketMore").setAttribute("aria-expanded", "false");
}
function setCat(id, btn){
  state.cat = id;
  state.subcat = "";
  document.querySelectorAll("#catrail .cat").forEach(b=>b.setAttribute("aria-pressed", b===btn));
  renderSubcats();
  buildFilters();
  render();
  // The panel fills a good part of a phone screen: bring what the tap changed
  // into view, the sub-categories if this category has some, else the listings.
  if(catPhoneLayout.matches){
    const next = document.querySelector("#subcatPanel.show") || document.querySelector(".layout");
    if(next) next.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block:"start"});
  }
}

function filterByCategory(id){
  state.cat = id;
  state.subcat = "";
  buildCats();
  buildFilters();
  render();
}

function filterBySubcategory(id){
  state.subcat = id;
  renderSubcats();
  render();
}

function filterByArea(area){
  state.area = area;
  document.getElementById("area").value = area;
  document.getElementById("filterArea").value = area;
  render();
}

function chooseIslandSide(side){
  state.sides.clear();
  if(side) state.sides.add(side);
  state.area = "";
  document.getElementById("area").value = "";
  buildFilters();
  render();
}

function setFilterValue(key, value){
  state[key] = value;
  render();
}

function activeFilterTotal(){
  let count = 0;
  if(state.cat!=="all") count++;
  if(state.subcat) count++;
  if(state.q) count++;
  if(state.area) count++;
  if(document.getElementById("pmin").value || document.getElementById("pmax").value) count++;
  return count;
}

function resetFilters(){
  state.cat = "all";
  state.subcat = "";
  state.q = "";
  state.area = "";
  state.sides.clear();
  state.conds.clear();
  state.sellerType = "all";
  state.availability = "all";
  state.handover = "all";
  state.features.clear();
  document.getElementById("q").value = "";
  document.getElementById("area").value = "";
  document.getElementById("pmin").value = "";
  document.getElementById("pmax").value = "";
  buildCats(); buildFilters(); render();
}

function setSubcat(id, btn){
  state.subcat = id;
  document.querySelectorAll("#subcatGroups .subcat-chip").forEach(b=>b.setAttribute("aria-pressed", b===btn));
  buildFilters();
  render();
}

function scrollCats(dir){
  document.getElementById("catrail").scrollBy({left:dir * 360, behavior:"smooth"});
}

/* ---------------- PUSH NOTIFICATIONS (invitation after sign-in) ---------------- */
// Nobody turned notifications on by themselves, so a small card asks once after sign-in,
// then again at most every 5 days if the person chose "Plus tard". The tap on "Activer"
// is the user gesture browsers need before asking for permission.
const PUSH_INVITE_KEY = "bst-push-invite";
let pushInviteTimer = null;
function schedulePushInvite(delay = 4000, tries = 0){
  clearTimeout(pushInviteTimer);
  pushInviteTimer = setTimeout(()=>showPushInvite(tries), delay);
}
async function showPushInvite(tries){
  if(!state.user || !(window.Push && Push.supported()) || document.getElementById("pushInvite")) return;
  try { if(Date.now() - Number(localStorage.getItem(PUSH_INVITE_KEY) || 0) < 5 * 86400000) return; } catch(e){}
  let status = "unsupported";
  try { status = await Push.status(); } catch(e){}
  if(status !== "default" && status !== "ready") return;
  // Wait for open windows and the cookie banner, which would cover the card.
  const consent = document.getElementById("bst-consent");
  if(document.querySelector(".modal.open") || (consent && consent.offsetParent !== null)){
    if(tries < 8) schedulePushInvite(15000, tries + 1);
    return;
  }
  const fr = state.lang === "fr";
  const card = document.createElement("div");
  card.id = "pushInvite";
  card.className = "push-invite";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-live", "polite");
  card.innerHTML = `<div class="push-invite-icon" aria-hidden="true">🔔</div>
    <div class="push-invite-copy"><b>${fr ? "Ne ratez aucun message" : "Never miss a message"}</b>
    <span>${fr ? "Activez les notifications pour savoir quand un acheteur ou un vendeur vous écrit." : "Turn on notifications to know when a buyer or seller writes to you."}</span></div>
    <div class="push-invite-actions"><button type="button" class="push-invite-later">${fr ? "Plus tard" : "Later"}</button>
    <button type="button" class="push-invite-on">${fr ? "Activer" : "Turn on"}</button></div>`;
  const close = ()=>{ try { localStorage.setItem(PUSH_INVITE_KEY, String(Date.now())); } catch(e){} card.remove(); };
  card.querySelector(".push-invite-later").addEventListener("click", close);
  card.querySelector(".push-invite-on").addEventListener("click", async ()=>{ close(); await toggleProfilePushNotifications(); });
  document.body.appendChild(card);
}

/* ---------------- PUSH NOTIFICATIONS (profile shortcut) ---------------- */
async function toggleProfilePushNotifications(btn){
  if(!(window.Push && Push.supported())){
    showToast(state.lang==="fr" ? "Notifications non disponibles sur ce navigateur." : "Notifications aren't available in this browser.");
    return;
  }
  const s = await Push.status();
  if(s === "denied"){
    showToast(state.lang==="fr" ? "Notifications bloquées — autorisez-les dans les réglages du navigateur." : "Notifications are blocked — allow them in your browser settings.");
    return;
  }
  if(s === "on"){
    await Push.disable();
    showToast(state.lang==="fr" ? "Notifications désactivées." : "Notifications turned off.");
  } else {
    const r = await Push.enable();
    if(r.ok) showToast(state.lang==="fr" ? "Notifications activées." : "Notifications turned on.");
    else if(r.status === "denied") showToast(state.lang==="fr" ? "Permission refusée." : "Permission denied.");
    else showToast(state.lang==="fr" ? "Activation impossible pour le moment." : "Couldn't turn notifications on right now.");
  }
  refreshPushToolLabel(btn || document.getElementById("pushTool"));
}
// A bell card with an on/off switch, used in the profile. Same action as the bell panel.
function pushCardHTML(){
  if(!(window.PUSH_ENABLED && window.Push && Push.supported && Push.supported())) return "";
  const fr = state.lang === "fr";
  return `<section class="push-card" id="pushCard">
    <div class="push-card-icon" aria-hidden="true">🔔</div>
    <div class="push-card-copy"><b>${fr ? "Notifications" : "Notifications"}</b>
      <span id="pushCardStatus">${fr ? "Soyez prévenu des nouveaux messages, même l'app fermée." : "Get told about new messages, even when the app is closed."}</span></div>
    <button type="button" class="push-switch" id="pushCardToggle" role="switch" aria-checked="false"
      data-click="togglePushNotifications" data-click-args='["__EVENT__"]'
      aria-label="${fr ? "Activer ou désactiver les notifications" : "Turn notifications on or off"}"><span class="push-switch-dot"></span></button>
  </section>`;
}
// Keeps every notification control (bell panel + profile card) showing the same state.
async function refreshPushCard(){
  const card = document.getElementById("pushCard");
  if(!card) return;
  const sw = card.querySelector("#pushCardToggle");
  const status = card.querySelector("#pushCardStatus");
  const fr = state.lang === "fr";
  let state_ = "default";
  try { state_ = await Push.status(); } catch(e){}
  const on = state_ === "on";
  const blocked = state_ === "denied" || state_ === "unsupported";
  sw.classList.toggle("is-on", on);
  sw.setAttribute("aria-checked", on ? "true" : "false");
  sw.disabled = blocked;
  status.textContent = on
    ? (fr ? "Activées. Vous recevez les alertes de messages." : "On. You get message alerts.")
    : state_ === "denied" ? (fr ? "Bloquées dans les réglages du téléphone." : "Blocked in the phone settings.")
    : state_ === "unsupported" ? (fr ? "Non disponibles sur cet appareil." : "Not available on this device.")
    : (fr ? "Désactivées. Activez-les pour ne rien manquer." : "Off. Turn them on so you don't miss anything.");
}
function refreshPushToolLabel(btn){
  if(!btn || !(window.Push && Push.status)) return;
  Push.status().then(s=>{
    const on = s === "on";
    const b = btn.querySelector("b"), sp = btn.querySelector("span");
    if(b) b.textContent = on
      ? (state.lang==="fr" ? "Désactiver les notifications" : "Turn off notifications")
      : (state.lang==="fr" ? "Activer les notifications" : "Turn on notifications");
    if(sp) sp.textContent = on
      ? (state.lang==="fr" ? "Vous recevez les alertes de messages." : "You get message alerts.")
      : (state.lang==="fr" ? "Soyez prévenu des nouveaux messages, même l'app fermée." : "Get told about new messages, even when the app is closed.");
  });
}
function toggleFav(id, btn){
  if(arguments[2]) arguments[2].stopPropagation();
  const key = idKey(id);
  if(state.favs.has(key)) state.favs.delete(key); else state.favs.add(key);
  const on = state.favs.has(key);
  document.querySelectorAll('[data-favorite-id]').forEach(button=>{
    if(button.dataset.favoriteId !== key) return;
    button.setAttribute("aria-pressed", on);
    button.innerHTML = on ? "&#9829;" : "&#9825;";
    button.setAttribute("aria-label", on
      ? (state.lang === "fr" ? "Retirer des favoris" : "Remove from favourites")
      : (state.lang === "fr" ? "Ajouter aux favoris" : "Add to favourites"));
  });
  btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop");
  document.getElementById("favCount").textContent = state.favs.size;
  document.getElementById("favBtn").classList.toggle("on", state.favs.size>0);
  persistState();
}
function scrollFavs(){
  if(!gridList.some(l=>state.favs.has(idKey(l.id))) && L.some(l=>state.favs.has(idKey(l.id)))) resetFilters();
  const favIndex = gridList.findIndex(l=>state.favs.has(idKey(l.id)));
  while(favIndex >= gridShown && gridShown < gridList.length) showMoreListings();
  const first = [...document.querySelectorAll(".fav[aria-pressed=true]")][0];
  if(first){
    first.closest(".card").scrollIntoView({behavior:"smooth", block:"center"});
    showToast(state.lang==="fr" ? "Favoris affichés." : "Saved items shown.");
  } else {
    showToast(state.lang==="fr" ? "Aucun favori pour l'instant." : "No saved items yet.");
  }
}
function openMyListings(){
  if(!state.user){
    requireAccount("profile");
    return;
  }
  const own = L.find(l=>isOwnListing(l));
  closeModal("profileModal");
  if(own){
    openListing(own.id);
  } else {
    showToast(t().profileNoListings);
    openPostModal();
  }
}

function renewalActionFromUrl(){
  const params = new URLSearchParams(location.search);
  const action = params.get("renew");
  const listingId = params.get("listing");
  if(!listingId || !["keep", "sold", "delete"].includes(action || "")) return null;
  return { listingId, action };
}

function clearRenewalActionFromUrl(){
  const url = new URL(location.href);
  url.searchParams.delete("renew");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
}

// Back from Stripe Checkout (?checkout= for a Pro plan, ?boost= for a boost).
// The webhook applies the purchase a moment after the redirect, so listings
// and the profile are reloaded shortly afterwards rather than trusted now.
function handlePaymentReturnFromUrl(){
  const params = new URLSearchParams(location.search);
  const kind = params.has("boost") ? "boost" : params.has("checkout") ? "checkout" : "";
  if(!kind) return;
  const paid = params.get(kind) === "success";
  const url = new URL(location.href);
  url.searchParams.delete(kind);
  history.replaceState(null, "", url.pathname + url.search + url.hash);
  if(!paid){
    showToast(state.lang === "fr" ? "Paiement annulé. Rien n'a été débité." : "Payment cancelled. You were not charged.");
    return;
  }
  showToast(kind === "boost"
    ? (state.lang === "fr" ? "Paiement reçu. Votre boost s'active dans quelques instants." : "Payment received. Your boost will be active in a moment.")
    : (state.lang === "fr" ? "Paiement reçu. Votre compte Pro s'active dans quelques instants." : "Payment received. Your Pro account will be active in a moment."));
  if(!(window.SB && SB.enabled())) return;
  setTimeout(async ()=>{
    await SB.hydrate();
    const sbUser = SB.currentUser ? await SB.currentUser() : null;
    if(sbUser) await applySupabaseUser(sbUser);
    render();
  }, 4000);
}

// Handles the unsubscribe link in the listing-renewal reminder email
// (?unsub=renewal&token=<private unsubscribe token>). Works whether or not
// the visitor is signed in -- that's the point of an unsubscribe link -- so
// it calls the RPC directly rather than going through requireAccount().
// Emails sent before the token existed carry ?uid=<profile id>; a profile
// id is public, so that form only works for the signed-in owner.
async function handleUnsubscribeFromUrl(){
  const params = new URLSearchParams(location.search);
  if(params.get("unsub") !== "renewal") return;
  const token = params.get("token");
  const uid = params.get("uid");
  const url = new URL(location.href);
  url.searchParams.delete("unsub");
  url.searchParams.delete("token");
  url.searchParams.delete("uid");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
  if(!token && !uid) return;
  const live = canUseSupabaseAdmin() || (window.SB && SB.enabled());
  const ok = !live ? false
    : token ? await SB.unsubscribeRenewalEmails(token)
    : await SB.unsubscribeOwnRenewalEmails(uid);
  showToast(ok
    ? (state.lang==="fr" ? "Vous ne recevrez plus ces rappels." : "You will no longer receive these reminders.")
    : !token
      ? (state.lang==="fr" ? "Connectez-vous, puis rouvrez ce lien pour vous désinscrire." : "Sign in, then open this link again to unsubscribe.")
      : (state.lang==="fr" ? "Échec de la désinscription." : "Unsubscribe failed."));
}

async function handleListingRenewalActionFromUrl(){
  const pending = renewalActionFromUrl();
  if(!pending) return;
  if(!state.user){
    requireAccount("profile");
    showToast(state.lang==="fr" ? "Connectez-vous pour gérer cette annonce." : "Log in to manage this listing.");
    return;
  }
  const l = L.find(item=>idKey(item.id) === idKey(pending.listingId));
  if(!l){
    showToast(state.lang==="fr" ? "Annonce introuvable." : "Listing not found.");
    return;
  }
  if(!isOwnListing(l)){
    showToast(state.lang==="fr" ? "Cette action est réservée au vendeur." : "This action is for the seller only.");
    return;
  }
  let saved = false;
  if(pending.action === "keep") saved = await confirmListingAvailable(l.id);
  // a link must never remove a listing on its own: anyone can send one to the seller
  if(pending.action === "sold" && window.confirm(state.lang==="fr" ? "Marquer cette annonce comme vendue et la retirer ?" : "Mark this listing as sold and remove it?")) saved = await markSoldAndRemove(l.id);
  if(pending.action === "delete") saved = await deleteOwnListing(l.id);
  if(saved) clearRenewalActionFromUrl();
}

function showTrustInfo(type){
  const messages = {
    email: state.lang==="fr" ? "Email vérifié: ce compte peut recevoir les messages importants." : "Verified email: this account can receive important messages.",
    pro: state.lang==="fr" ? "Compte Pro: plan professionnel actif." : "Pro account: active professional plan.",
    member: state.lang==="fr" ? "Membre de confiance: profil avec activité normale et historique positif." : "Trusted member: normal activity and positive history.",
    reply: state.lang==="fr" ? "Réponse rapide: le vendeur répond généralement vite aux acheteurs." : "Fast reply: the seller usually replies quickly."
  };
  showToast(messages[type] || t().comingSoon);
}
function openProfileStat(type){
  if(type === "listings") return openMyListings();
  if(type === "saved"){
    closeModal("profileModal");
    scrollFavs();
    return;
  }
  if(type === "messages"){
    closeModal("profileModal");
    openMessages();
    return;
  }
}
function openCategoryPost(category){
  closeModal("boostModal");
  state.cat = category || "all";
  state.subcat = "";
  openPostModal();
}
function saveSearch(){
  const btn = document.getElementById("saveBtn");
  if(!btn) return;
  const parts = [];
  if(state.cat!=="all") parts.push(CATS.find(c=>c.id===state.cat)[state.lang]);
  const subcatItem = state.subcat ? SUBCATS[state.cat]?.groups.flatMap(group=>group.items).find(item=>item.id===state.subcat) : null;
  if(subcatItem) parts.push(subcatItem[state.lang]);
  if(state.q) parts.push(`"${state.q}"`);
  if(state.area) parts.push(state.area);
  state.sides.forEach(s=> parts.push(s==="fr" ? "🇫🇷" : "🇳🇱"));
  if(state.sellerType==="pro") parts.push(t().professionalSeller);
  if(state.sellerType==="private") parts.push(t().individualSeller);
  if(state.availability!=="all") parts.push({available:t().availableOnly,reserved:t().reservedOnly,sold:t().soldOnly}[state.availability]);
  if(state.handover!=="all") parts.push({pickup:t().pickupOnly,delivery:t().deliveryPossible,meetup:t().meetupPossible}[state.handover]);
  if(state.features.has("urgent")) parts.push(t().urgentOnly);
  if(state.features.has("negotiable")) parts.push(t().negotiableOnly);
  if(state.features.has("delivery")) parts.push(t().deliveryOnly);
  const label = parts.length ? parts.join(" · ") : t().onIsland;
  const saved = {
    id:`search-${Date.now()}`, label,
    cat:state.cat, subcat:state.subcat, q:state.q, area:state.area, cur:state.cur,
    sides:[...state.sides], conds:[...state.conds],
    sellerType:state.sellerType, availability:state.availability,
    handover:state.handover, features:[...state.features],
    pmin:document.getElementById("pmin").value,
    pmax:document.getElementById("pmax").value
  };
  const signature = JSON.stringify({...saved,id:"",label:""});
  if(!state.saved.some(item=>JSON.stringify({...item,id:"",label:""})===signature)) state.saved.push(saved);
  btn.classList.add("saved");
  btn.textContent = state.lang==="fr" ? "Recherche enregistrée ✓" : "Search saved ✓";
  setTimeout(()=>{ btn.classList.remove("saved"); btn.textContent = t().saveSearch; }, 1600);
  renderSavedSearches();
  persistState();
}
function renderSavedSearches(){
  const list = document.getElementById("savedList");
  if(!list) return;
  list.innerHTML = state.saved.map(item=>`
    <span class="s">
      <button type="button" data-click="applySavedSearch" data-click-args='${dataArgs([item.id])}'>${esc(item.label)}</button>
      <button type="button" class="remove-search" data-click="removeSavedSearch" data-click-args='${dataArgs([item.id])}' aria-label="${state.lang==="fr"?"Supprimer la recherche":"Remove search"}">x</button>
    </span>`).join("");
}
function applySavedSearch(id){
  const item = state.saved.find(saved=>saved.id===id);
  if(!item || !item.cat) return;
  state.cat = item.cat;
  state.subcat = item.subcat || "";
  state.q = item.q || "";
  state.area = item.area || "";
  state.cur = item.cur || state.cur;
  state.sides = new Set(item.sides || []);
  state.conds = new Set(item.conds || []);
  state.sellerType = item.sellerType || "all";
  state.availability = item.availability || "all";
  state.handover = item.handover || "all";
  state.features = new Set(item.features || []);
  document.getElementById("q").value = state.q;
  document.getElementById("area").value = state.area;
  document.getElementById("pmin").value = item.pmin || "";
  document.getElementById("pmax").value = item.pmax || "";
  buildCats(); buildFilters(); setCurrency(state.cur); render();
}
function removeSavedSearch(id){
  state.saved = state.saved.filter(item=>item.id!==id);
  renderSavedSearches();
  persistState();
}
function toggleFilters(open){
  document.getElementById("filters").classList.toggle("open", open);
  document.getElementById("scrim").classList.toggle("show", open);
  syncOverlayHistory();
}

// Builds the signup consent label via real DOM nodes rather than
// innerHTML/textContent -- it needs two genuine <a> links, and the
// data-i18n mechanism (el.textContent = ...) would strip any markup on
// every language switch, so this can't go through the generic i18n loop.
// Content here is 100% static/hardcoded, never derived from user or
// remote data, so building it with createElement is just about
// surviving re-renders, not an XSS concern.
function updateTermsConsentLabel(el){
  el.textContent = "";
  const parts = state.lang==="fr"
    ? ["J'ai 18 ans ou plus et j'accepte les ", "Conditions d'utilisation", " et la ", "Politique de confidentialité", "."]
    : ["I am 18 or older and I agree to the ", "Terms of Use", " and ", "Privacy Policy", "."];
  el.appendChild(document.createTextNode(parts[0]));
  const terms = document.createElement("a");
  terms.href = "/terms.html"; terms.target = "_blank"; terms.rel = "noopener"; terms.textContent = parts[1];
  el.appendChild(terms);
  el.appendChild(document.createTextNode(parts[2]));
  const privacy = document.createElement("a");
  privacy.href = "https://buyselltradesxm-cloud.github.io/legal/privacy.html"; privacy.target = "_blank"; privacy.rel = "noopener"; privacy.textContent = parts[3];
  el.appendChild(privacy);
  el.appendChild(document.createTextNode(parts[4]));
}

/* ---------------- I18N SWAP ---------------- */
function setLang(lang, remember = true){
  if(!I18N[lang]) lang = "en";
  state.lang = lang;
  sortCats(lang);
  if(remember) state.langExplicit = true;
  try { localStorage.setItem("bst_lang", lang); } catch(e) {}
  document.documentElement.lang = lang;
  document.querySelectorAll(".lang button").forEach(b=>
    b.setAttribute("aria-pressed", b.textContent.trim().toLowerCase()===lang));
  document.querySelectorAll("[data-i18n]").forEach(el=>{
    const k = el.getAttribute("data-i18n");
    if(t()[k]) el.textContent = t()[k];
  });
  document.querySelectorAll("[data-i18n-ph]").forEach(el=>{
    const k = el.getAttribute("data-i18n-ph");
    if(t()[k]) el.setAttribute("placeholder", t()[k]);
  });
  // Texts written in French in the page itself carry their English in data-en.
  document.querySelectorAll("[data-en]").forEach(el=>{
    if(el.dataset.fr === undefined) el.dataset.fr = el.textContent;
    el.textContent = lang === "en" ? el.dataset.en : el.dataset.fr;
  });
  // House promos are drawn once: draw them again in the new language.
  document.querySelectorAll('[data-ad-kind="house"]').forEach(el=>{
    el.removeAttribute("data-ad-state"); el.removeAttribute("data-ad-kind");
  });
  if(window.Ads && Ads.refresh) Ads.refresh();
  document.querySelectorAll(".post[data-mobile-label]").forEach(el=>{
    if(t().postShort) el.setAttribute("data-mobile-label", t().postShort);
  });
  if(window.SXM) SXM.refreshPrices();
  document.querySelectorAll("[data-terms-consent-label]").forEach(updateTermsConsentLabel);
  const accountPlan = document.getElementById("accountPlan");
  const accountSubmit = document.querySelector("#accountModal .auth-card button[type=submit]");
  if(accountPlan && accountSubmit) accountSubmit.textContent = isPaidPlan(accountPlan.value) ? t().continueToPayment : t().accountSubmit;
  buildCats(); buildFilters(); buildSort();
  if(document.querySelector("#postModal.open")) applyPostFieldProfile();
  document.getElementById("curPrefix").textContent = t().priceIn(state.cur);
  render();
  persistState();
  if(window.Capacitor?.getPlatform?.()==="android" && window.Capacitor.isPluginAvailable?.("SXMLayout")){
    const layout = window.Capacitor.Plugins?.SXMLayout || window.Capacitor.registerPlugin("SXMLayout");
    layout.nativeLanguageState({french:lang==="fr"}).catch(()=>{});
  }
}

function openModal(id){
  document.getElementById(id).classList.add("open");
  document.body.style.overflow = "hidden";
  if(window.SXM) SXM.refreshPrices();
  syncOverlayHistory();
}

function closeModal(id){
  document.getElementById(id).classList.remove("open");
  if(id === "detailModal") clearListingFromUrl();
  if(!document.querySelector(".modal.open")) document.body.style.overflow = "";
  // Natural transition point for a full-screen interstitial in the
  // packaged app. native-admob.js enforces cooldown + session cap, so
  // calling it on every close here is safe.
  if(id === "detailModal" && typeof window.__BST_ADMOB_INTERSTITIAL__ === "function"){
    try { window.__BST_ADMOB_INTERSTITIAL__(); } catch(e) {}
  }
  syncOverlayHistory();
}

/* ---------------- BACK BUTTON ----------------
 * While a window (a listing, a form, the phone filter drawer) is open, the
 * page holds one extra history entry. Back then closes the topmost window
 * instead of leaving the site; in the Android app the hardware Back button
 * follows the same history. overlayHistory is 1 while that entry exists,
 * overlayPopGuard counts our own history.back() calls still in flight. */
let overlayHistory = 0;
let overlayPopGuard = 0;
let pendingOverlayListingId = null;
function filtersDrawerOpen(){
  return document.getElementById("filters").classList.contains("open");
}
function anyOverlayOpen(){
  return !!document.querySelector(".modal.open") || filtersDrawerOpen();
}
function ensureOverlayHistoryEntry(){
  if(overlayHistory || overlayPopGuard || !window.history?.pushState) return;
  history.pushState({bstOverlay:true}, "");
  overlayHistory = 1;
}
function syncOverlayHistory(){
  if(!window.history?.pushState) return;
  if(anyOverlayOpen()){ ensureOverlayHistoryEntry(); return; }
  // Deferred: "close this window, open that one" keeps the same entry.
  setTimeout(()=>{
    if(anyOverlayOpen() || !overlayHistory) return;
    overlayHistory = 0;
    overlayPopGuard++;
    history.back();
  }, 0);
}
function closeTopOverlay(){
  const open = [...document.querySelectorAll(".modal.open")];
  const top = open[open.length - 1];
  if(!top){ toggleFilters(false); return; }
  if(top.id === "paymentModal") cancelPaymentFlow();
  else closeModal(top.id);
}
window.addEventListener("popstate", ()=>{
  if(overlayPopGuard){
    // Our own history.back() after a window was closed from the page.
    overlayPopGuard--;
    if(anyOverlayOpen()) ensureOverlayHistoryEntry();
    if(document.querySelector("#detailModal.open") && pendingOverlayListingId !== null){
      const id = pendingOverlayListingId;
      pendingOverlayListingId = null;
      syncListingToUrl(id);
    }else if(!document.querySelector("#detailModal.open")) clearListingFromUrl();
    return;
  }
  if(overlayHistory){
    overlayHistory = 0;
    closeTopOverlay();
    return;
  }
  if(history.state && history.state.bstOverlay){
    // Forward, onto an entry this page added for a window: reuse it for the
    // listing it names, or step back off it when there is nothing to show.
    overlayHistory = 1;
    const id = new URLSearchParams(window.location.search).get("listing");
    if(id && L.some(l=>idKey(l.id)===idKey(id))) openListing(id, false);
    else syncOverlayHistory();
    return;
  }
  openListingFromUrl(true);
});

function showToast(msg, onTap){
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  if(onTap){ // a real button, so the keyboard and screen readers can open it too
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = msg;
    button.onclick = ()=>{ toast.classList.remove("show"); onTap(); };
    toast.replaceChildren(button);
  }
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(()=>toast.classList.remove("show"), onTap ? 7000 : 2200);
}

function clearListingFromUrl(){
  pendingOverlayListingId = null;
  if(!window.history?.replaceState) return;
  const url = new URL(window.location.href);
  if(!url.searchParams.has("listing") && !url.searchParams.has("business")) return;
  url.searchParams.delete("business");
  url.searchParams.delete("listing");
  window.history.replaceState({}, "", url);
}

function syncListingToUrl(id){
  if(overlayPopGuard){ pendingOverlayListingId = id; return; }
  if(!window.history?.replaceState) return;
  // The listing address goes on the entry that Back removes, so the entry
  // underneath keeps the plain page address.
  ensureOverlayHistoryEntry();
  const url = new URL(window.location.href);
  url.searchParams.delete("business");
  url.searchParams.set("listing", id);
  window.history.replaceState({bstOverlay:true, listing:id}, "", url);
}

// "You may also like": other live listings from the same category, closest
// first (same subcategory before the rest), shown under the open listing.
// Hidden entirely when nothing matches -- an empty heading reads as a bug.
const SIMILAR_MAX = 12;

function similarListings(current){
  if(!current || !current.cat) return [];
  const demoOk = demoListingsAllowed();
  const sameSub = [];
  const sameCat = [];
  for(const l of L){
    if(String(l.id) === String(current.id)) continue;
    if(l.cat !== current.cat) continue;
    if(!demoOk && !l.sellerId) continue;          // same gate openListing uses
    if(listingIsSold(l) || listingIsExpired(l)) continue;
    (current.sub && l.sub === current.sub ? sameSub : sameCat).push(l);
  }
  return sameSub.concat(sameCat).slice(0, SIMILAR_MAX);
}

function similarListingsHTML(current){
  const picks = similarListings(current);
  if(!picks.length) return "";
  const title = state.lang === "fr" ? "Ces annonces peuvent vous int\u00e9resser" : "You may also like";
  return `<section class="similar" aria-labelledby="similarTitle">
      <h3 id="similarTitle">${esc(title)}</h3>
      <div class="similar-row">${picks.map(l=>cardHTML(l, false)).join("")}</div>
    </section>`;
}

function openListing(id, syncUrl = true){
  restoreListingsIfNeeded();
  const l = isAdminUser() ? findAdminListing(id) : L.find(x=>String(x.id)===String(id));
  if(!l) return;
  if(!demoListingsAllowed() && !l.sellerId) return;
  const profile = postFieldProfile(l.cat, l.sub || "");
  if(syncUrl) syncListingToUrl(l.id);
  const gallery = listingGallery(l);
  const media = gallery[0] || mediaFor(l);
  const listingTitle = titleFor(l);
  const side = l.side === "fr" ? t().frSide : t().nlSide;
  const shareUrl = shareUrlFor(l);
  // Studio Pro listings (pro-studio.js) add their activity details.
  const detailDesc = window.proDescriptionFor ? proDescriptionFor(l) : descriptionFor(l);
  const detailExtra = vehicleDetailsHTML(l) + (window.proDetailsHTML ? proDetailsHTML(l) : "");
  const detail = document.getElementById("detailBody");
  const thumbs = gallery.length > 1 ? `
    <div class="photo-preview" style="margin-top:10px">
        ${gallery.map((item,i)=>`<button type="button" class="gallery-thumb ${i===0 ? "active" : ""}" data-full="${esc(item.img)}" data-alt="${esc(item.alt)}" data-click="setMainListingPhoto" data-click-args='${dataArgs([l.id, "__DATA__:full", "__DATA__:alt", "__THIS__"])}' aria-label="${esc(listingTitle)} photo ${i+1}"><img src="${esc(item.img)}" alt="${esc(item.alt)}" loading="eager"></button>`).join("")}
    </div>` : "";
  document.getElementById("detailTitle").textContent = listingTitle;
  detail.innerHTML = `
    <div class="detail-grid ${profile.photos ? "" : "no-media"}">
      <div class="detail-meta">
        <div class="listing-primary">
          ${profile.price ? `<div class="detail-price">${listingPriceHTML(l)}</div>` : ""}
          <p>${esc(listingTitle)}</p>
        </div>
        <p class="ld-where">${listingLocationHTML(l.area)} · ${side} · ${agoHTML(l.ph)}</p>
        <a class="secondary-btn whatsapp-share ld-wa-share" href="https://wa.me/?text=${encodeURIComponent(`${titleFor(l)} - ${shareUrlFor(l)}`)}" target="_blank" rel="noopener">${state.lang==="fr" ? "Partager sur WhatsApp" : "Share on WhatsApp"}</a>
        ${listingSellerCardHTML(l)}
        ${listingKeyInfoHTML(l, profile)}
        ${detailExtra}
        ${listingDescriptionHTML(detailDesc)}
        ${isOwnListing(l) ? listingOwnerPanelHTML(l) : listingIsSold(l)
          ? `<div class="sold-notice">${state.lang==="fr" ? "Cette annonce est vendue. La messagerie est fermée." : "This listing is sold. Messaging is closed."}</div>`
          : chatHTML(l.id)}
        <div class="detail-actions">
          ${state.user || listingIsSold(l) ? "" : `<button type="button" class="primary-btn" data-click="requestListingLogin" data-click-args='${dataArgs([l.id])}'>${state.lang==="fr"?"Se connecter pour discuter":"Log in to chat"}</button>`}
          ${isOwnListing(l) && !listingIsSold(l) && !hasActiveProSubscription(state.user) ? `<button type="button" class="primary-btn" data-click="openBoostCheckout" data-click-args='${dataArgs([l.id, "__EVENT__"])}'>${t().boostCta}</button>` : ""}
          <button type="button" class="primary-btn" data-click="shareListing" data-click-args='${dataArgs([l.id, "__EVENT__"])}'>${DETAIL_ICONS.share}${t().shareLabel}</button>
          ${isOwnListing(l) ? "" : `<button type="button" class="secondary-btn" data-click="toggleFavFromDetail" data-click-args='${dataArgs([l.id])}'>${state.favs.has(idKey(id))?DETAIL_ICONS.heartOn+t().savedLabel:DETAIL_ICONS.heart+t().saveLabel}</button>`}
          ${l.area ? `<a class="secondary-btn map-btn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.area}, ${l.side === "nl" ? "Sint Maarten" : "Saint-Martin"}`)}" target="_blank" rel="noopener">${DETAIL_ICONS.pin}${state.lang==="fr"?"Voir le secteur sur la carte":"View area on map"}</a>` : ""}
          ${isOwnListing(l) ? "" : `<button type="button" class="secondary-btn report-btn" data-click="openReportModal" data-click-args='${dataArgs([l.id])}'>${t().reportLabel}</button>`}
        </div>
        <div class="share-box">
          <div>
            <b>${t().shareTitle}</b>
            <p>${t().shareHelp}</p>
          </div>
          <div class="share-row">
            <input id="shareUrl-${l.id}" value="${esc(shareUrl)}" readonly inputmode="none" data-click="selectInputText" data-click-args='${dataArgs(["__EVENT__"])}' aria-label="${t().shareTitle}">
            <button type="button" class="secondary-btn" data-click="copyListingLink" data-click-args='${dataArgs([l.id, "__EVENT__"])}'>${t().copyLink}</button>
          </div>
        </div>
        <aside class="listing-detail-ad" aria-label="Publicité" data-ad-placement="listing-detail"></aside>
        ${similarListingsHTML(l)}
      </div>
      ${profile.photos ? `<div class="detail-media">
        <button type="button" class="detail-photo" data-click="openPhotoViewer" data-click-args='${dataArgs([l.id])}' aria-label="${state.lang==="fr"?"Voir la photo en grand":"View photo full screen"}"><img id="mainPhoto-${l.id}" src="${esc(media.img)}" alt="${esc(media.alt)}"></button>
        ${thumbs}
      </div>` : ""}
    </div>`;
  openModal("detailModal");
  detail.scrollTop = 0;   // opening a suggestion must start at the new listing's top
  setTimeout(()=>scrollChatToBottom(l.id), 0);
  // Annonce d'un vendeur réel : on remplace la conversation simulée par l'historique Supabase.
  if(window.SB && SB.enabled() && state.user && state.user.provider === "supabase" && l.sellerId && l.sellerId !== state.user.id){
    hydrateRealThread(l.id);
  }
}

function openListingFromAdmin(id){
  closeModal("adminModal");
  setTimeout(()=>openListing(id), 80);
}

function toggleFavFromDetail(id){
  const key = idKey(id);
  if(state.favs.has(key)) state.favs.delete(key); else state.favs.add(key);
  persistState();
  render();
  openListing(id);
  showToast(state.favs.has(key) ? t().savedToast : t().removedToast);
}

function androidShareBridge(){
  const cap = window.Capacitor;
  if (!cap || cap.getPlatform?.() !== 'android' || !cap.isPluginAvailable?.('SXMShare')) return null;
  return cap.Plugins?.SXMShare || cap.registerPlugin?.('SXMShare');
}
async function copyText(text){
  const native = androidShareBridge();
  if(native && /^https:\/\/buyselltradesxm\.com\//.test(text)){
    try{ await native.copy({url:text}); return true; }catch(_){}
  }
  if(navigator.clipboard?.writeText && window.isSecureContext){
    try{
      await navigator.clipboard.writeText(text);
      return true;
    }catch(e){}
  }
  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "");
  helper.setAttribute("inputmode", "none");
  helper.style.position = "fixed";
  helper.style.left = "-9999px";
  document.body.appendChild(helper);
  helper.select();
  let ok = false;
  try{
    ok = document.execCommand("copy");
  }catch(e){
    ok = false;
  }
  helper.remove();
  return ok;
}

async function copyListingLink(id, e){
  if(e) e.stopPropagation();
  const input = document.getElementById(`shareUrl-${id}`);
  const url = input?.value || listingUrl(id);
  const ok = await copyText(url);
  showToast(ok ? t().linkCopied : (state.lang==="fr" ? "Lien prêt à copier." : "Link ready to copy."));
}

async function shareListing(id, e){
  if(e) e.stopPropagation();
  const l = L.find(x=>idKey(x.id)===idKey(id));
  if(!l) return;
  const payload = listingSharePayload(l);
  const native = androidShareBridge();
  if(native){
    try{ await native.share({url:payload.url}); return; }
    catch(_){ showToast(state.lang==='fr' ? 'Partage indisponible. Réessayez.' : 'Sharing unavailable. Please retry.'); return; }
  }
  if(navigator.share){
    try{
      await navigator.share(payload);
      return;
    }catch(err){
      if(err?.name === "AbortError") return;
    }
  }
  const copied = await copyText(payload.url);
  showToast(copied ? t().linkCopied : (state.lang==='fr' ? 'Impossible de copier le lien. Réessayez.' : 'Could not copy link. Please retry.'));
}

let reportingListingId = null;
const pendingReportForms = new WeakSet();

function openReportModal(id){
  if(!state.user){ showToast(t().reportLoginRequired); return; }
  reportingListingId = id;
  const body = document.getElementById("reportBody");
  if(!body) return;
  body.innerHTML = `
    <form class="form-panel" data-submit="submitReport" data-submit-args='["__EVENT__"]'>
      <p>${t().reportHelp}</p>
      <fieldset class="report-reasons" style="display:flex;flex-direction:column;gap:8px;border:0;padding:0;margin:0 0 12px;">
        <legend style="font-weight:700;margin-bottom:6px;">${t().reportReasonLabel}</legend>
        <label><input type="radio" name="reportReason" value="spam" required> ${t().reportReasonSpam}</label>
        <label><input type="radio" name="reportReason" value="inappropriate"> ${t().reportReasonInapp}</label>
        <label><input type="radio" name="reportReason" value="prohibited"> ${t().reportReasonProhibited}</label>
        <label><input type="radio" name="reportReason" value="duplicate"> ${t().reportReasonDuplicate}</label>
        <label><input type="radio" name="reportReason" value="other"> ${t().reportReasonOther}</label>
      </fieldset>
      <label>${t().reportNotesLabel}
        <textarea id="reportNotes" rows="3" maxlength="500" placeholder="${esc(t().reportNotesPh)}"></textarea>
      </label>
      <div class="detail-actions">
        <button type="submit" class="primary-btn">${t().reportSubmit}</button>
        <button type="button" class="secondary-btn" data-click="closeModal" data-click-args='["reportModal"]'>${t().cancelLabel}</button>
      </div>
    </form>`;
  openModal("reportModal");
}

async function submitReport(e){
  if(e) e.preventDefault();
  const form = e?.target;
  if(!form || !reportingListingId || !state.user || pendingReportForms.has(form)) return false;
  const listingId = reportingListingId;
  const userId = state.user.id;
  const revision = authProjectionRevision;
  pendingReportForms.add(form);
  const reasonInput = form.querySelector('input[name="reportReason"]:checked');
  const reason = reasonInput ? reasonInput.value : "other";
  const notes = form.querySelector("#reportNotes")?.value?.trim() || "";
  const submitBtn = form.querySelector('button[type="submit"]');
  if(submitBtn) submitBtn.disabled = true;
  let ok = false;
  try {
    if(window.SB && SB.enabled() && SB.createReport){
      const r = await SB.createReport(listingId, reason, notes);
      ok = !!r;
    }
  } catch(err){ console.warn("[report]", err); }
  pendingReportForms.delete(form);
  if(submitBtn) submitBtn.disabled = false;
  if(state.user?.id !== userId || revision !== authProjectionRevision ||
    reportingListingId !== listingId || document.querySelector("#reportBody form") !== form) return false;
  if(ok){
    showToast(t().reportSent);
    closeModal("reportModal");
    reportingListingId = null;
  } else {
    showToast(t().reportFailed);
  }
  return false;
}

function scrollChatToBottom(id){
  const log = document.getElementById(`chatLog-${id}`);
  if(log) log.scrollTop = log.scrollHeight;
}

const pendingMessageInputs = new WeakSet();

// Shows the message in the chat at once, greyed "Sending…", while the server confirms it.
function showPendingBubble(log, text){
  if(!log) return null;
  log.querySelector(".msgr-log-empty")?.remove();
  log.insertAdjacentHTML("beforeend", `<div class="bubble me" style="opacity:.6"><small>${state.lang==="fr" ? "Envoi…" : "Sending…"}</small>${esc(text)}</div>`);
  log.scrollTop = log.scrollHeight;
  return log.lastElementChild;
}

// Store apps only: once the 5 free messages for a listing are used, offer a rewarded video (+5 messages).
// Returns true when the server confirmed the reward; otherwise it has already told the user why.
// "Free account: 5 messages per listing" and, in the store apps, the rewarded video button (+5 messages).
function chatLimitHTML(listingId){
  const fr = state.lang === "fr";
  const video = listingId != null && String(listingId) !== "0" && !!window.__BST_REWARD_MESSAGES_READY__?.();
  return `<div class="chat-limit">
    <span class="chat-limit-note">${t().chatLimitNotice}</span>
    ${video ? `<button type="button" class="chat-reward" data-click="watchVideoForMessages" data-click-args='${dataArgs([listingId, "__THIS__"])}'
      aria-label="${fr ? "Regarder une vidéo pour gagner 5 messages" : "Watch a video to earn 5 messages"}"><span aria-hidden="true">&#9654;</span> +5 messages</button>` : ""}
  </div>`;
}
function renderMessengerLimit(conv){
  const box = document.getElementById("msgrLimit");
  if(!box) return;
  const show = !!(conv && state.user && !hasActiveProSubscription(state.user));
  box.hidden = !show;
  box.innerHTML = show ? chatLimitHTML(conv.listingId) : "";
}
// Only on the user's own tap: Google's rewarded video, then the server confirms +5 messages for this listing.
async function watchVideoForMessages(listingId, btn){
  const fr = state.lang === "fr";
  if(!state.user || !window.__BST_REWARD_MESSAGES__) return;
  if(btn) btn.disabled = true;
  try {
    const result = await window.__BST_REWARD_MESSAGES__(listingId, state.user.id);
    showToast(result === "granted" ? (fr ? "+5 messages ajoutés pour cette annonce" : "+5 messages added for this listing")
      : result === "skipped" ? (fr ? "Vidéo fermée avant la fin : aucun message ajouté." : "Video closed before the end: no messages added.")
      : (fr ? "Aucune vidéo disponible pour le moment. Réessayez plus tard." : "No video available right now. Please try again later."));
  } finally { if(btn) btn.disabled = false; }
}

async function earnMessagesWithVideo(listingId){
  const fr = state.lang === "fr";
  if(!listingId || !window.__BST_REWARD_MESSAGES_READY__?.()){ showToast(t().freeMessageLimit); return false; }
  if(!confirm(fr ? "Vous avez utilisé vos 5 messages gratuits pour cette annonce. Regarder une courte vidéo pour envoyer 5 messages de plus ?"
                 : "You've used your 5 free messages for this listing. Watch a short video to send 5 more?")){ showToast(t().freeMessageLimit); return false; }
  const result = await window.__BST_REWARD_MESSAGES__(listingId, state.user?.id);
  if(result === "granted") return true;
  showToast(result === "skipped"
    ? (fr ? "Vidéo fermée avant la fin : aucun message ajouté." : "Video closed before the end: no messages added.")
    : (fr ? "Aucune vidéo disponible pour le moment. Réessayez plus tard ou passez à Pro." : "No video available right now. Try again later or upgrade to Pro."));
  return false;
}

async function sendConfirmedMessage(input, opts, canClearInput = () => true){
  if(input && pendingMessageInputs.has(input)) return null;
  const userId = state.user?.id;
  const revision = authProjectionRevision;
  if(input) pendingMessageInputs.add(input);
  try{
    if(!(window.SB && SB.enabled() && SB.sendMessage) || !opts.recipientId || isBlockedUser(opts.recipientId)) throw new Error("Messaging unavailable");
    let sent = await SB.sendMessage(opts);
    if(sent?.error_code === "free_listing_message_limit_reached"){
      if(!(await earnMessagesWithVideo(opts.listingId))) return null;
      sent = await SB.sendMessage(opts);
      if(sent?.error_code === "free_listing_message_limit_reached"){ showToast(t().freeMessageLimit); return null; }
    }
    if(!sent) throw new Error("Message was not saved");
    if(state.user?.id !== userId || authProjectionRevision !== revision) return null;
    // Preserve anything typed while this request was in flight.
    if(input && canClearInput() && input.value.trim() === opts.body) input.value = "";
    return sent;
  }catch(e){
    showToast(state.lang==="fr" ? "Envoi non confirmé. Vérifiez la conversation avant de réessayer." : "Message delivery not confirmed. Check the conversation before retrying.");
    return null;
  }finally{
    if(input) pendingMessageInputs.delete(input);
  }
}

async function sendListingMessage(id, e){
  if(e) e.preventDefault();
  if(!state.user){
    closeModal("detailModal");
    requireAccount(`listing:${id}`);
    return false;
  }
  const l = L.find(x=>idKey(x.id)===idKey(id));
  if(!l) return;
  const input = document.getElementById(`chatInput-${id}`);
  const text = (input?.value || t().defaultMessage).trim();
  if(!text) return false;

  // Vraie messagerie : annonce avec vendeur réel + utilisateur Supabase.
  // On envoie le message en base ; la réponse arrivera via le realtime,
  // pas via le faux "vendeur" simulé.
  if(state.user.provider === "supabase"){
    const pending = showPendingBubble(document.getElementById(`chatLog-${id}`), text);
    const sent = await sendConfirmedMessage(input, { listingId: id, recipientId: l.sellerId !== state.user.id ? l.sellerId : null, body: text, senderName: state.user.name });
    pending?.remove();
    if(!sent) return false;
    const rt = threadFor(id);
    rt.real = true;
    rt.seller = sellerName(l);
    const bubble = sbMsgToBubble(sent);
    rt.messages.push(bubble);
    rt.updated = state.lang==="fr" ? "maintenant" : "now";
    const rlog = document.getElementById(`chatLog-${id}`);
    if(rlog){ rlog.insertAdjacentHTML("beforeend", bubbleRowHTML(bubble, rt.seller)); scrollChatToBottom(id); }
    showToast(t().messageReady);
    render();
    return false;
  }

  const thread = threadFor(id);
  thread.messages.push({who:"buyer", fr:text, en:text, at:state.lang==="fr" ? "maintenant" : "now"});
  thread.updated = state.lang==="fr" ? "maintenant" : "now";
  if(input) input.value = "";
  const log = document.getElementById(`chatLog-${id}`);
  if(log){
    log.insertAdjacentHTML("beforeend", `
      <div class="bubble me">
        <small>${esc(state.user.name || "You")} · ${state.lang==="fr" ? "maintenant" : "now"}</small>
        ${esc(text)}
      </div>
      <div class="bubble" id="typing-${id}">
        <small>${esc(thread.seller)}</small>
        ${t().sellerTyping}
      </div>`);
    scrollChatToBottom(id);
  }
  setTimeout(()=>{
    const typing = document.getElementById(`typing-${id}`);
    const reply = sellerReply(l);
    thread.messages.push({who:"seller", fr:reply.fr, en:reply.en, at:state.lang==="fr" ? "maintenant" : "now"});
    thread.updated = state.lang==="fr" ? "maintenant" : "now";
    if(typing){
      typing.innerHTML = `<small>${esc(thread.seller)} · ${state.lang==="fr" ? "maintenant" : "now"}</small>${esc(reply[state.lang])}`;
      scrollChatToBottom(id);
    }
    persistState();
  }, 550);
  showToast(t().messageReady);
  persistState();
  render();
  return false;
}

async function quickChatAction(id, type){
  if(!state.user){
    closeModal("detailModal");
    requireAccount(`listing:${id}`);
    return;
  }
  const input = document.getElementById(`chatInput-${id}`);
  if(type === "location" && input) input.value = t().locationDraft;
  if(type === "offer" && input) input.value = `${t().offerDraft}${state.cur === "eur" ? "€" : "$"}`;
  if(type === "report"){
    if(state.user?.provider === "supabase"){
      try{
        if(!(window.SB && SB.enabled() && SB.createReport)) throw new Error("Reporting unavailable");
        const l = L.find(item=>String(item.id) === String(id));
        const saved = await SB.createReport(id, state.lang==="fr" ? "Signalement utilisateur" : "User report", l ? titleFor(l) : "");
        if(!saved) throw new Error("Report was not saved");
      }catch(e){
        showToast(state.lang==="fr" ? "Signalement non confirmé. Réessayez." : "Report not confirmed. Please try again.");
        return;
      }
    } else {
      const exists = adminReports.some(r=>String(r.listingId) === String(id) && r.status !== "resolved");
      if(!exists) adminReports.unshift({
        id:`rep-${id}-${Date.now()}`,
        listingId:id,
        reason:state.lang==="fr" ? "Signalement utilisateur" : "User report",
        status:"open",
        createdAt:new Date().toISOString()
      });
      persistState();
    }
    showToast(t().reportSent);
  }
  if(type === "block"){
    const l = L.find(item=>idKey(item.id) === idKey(id));
    if(l && l.sellerId && await blockUser(l.sellerId, sellerName(l))) closeModal("detailModal");
  }
  if(input && (type === "location" || type === "offer")) input.focus();
}

function isBlockedUser(id){
  return !!id && blockedUsers.some(b=>b.id === id);
}

async function loadBlockedUsers(){
  if(!(window.SB && SB.enabled() && SB.fetchBlocks) || !state.user || state.user.provider !== "supabase") return;
  const userId = state.user.id;
  let rows = null;
  try{ rows = await SB.fetchBlocks(); }catch(e){}
  if(!rows || state.user?.id !== userId) return;
  blockedUsers = rows;
  if(blockedUsers.length) render();
}

// Blocks another account: neither side can message the other, and the
// blocker no longer sees that person's conversations or listings.
async function blockUser(otherId, name){
  if(!state.user){ requireAccount("messages"); return false; }
  if(!otherId || otherId === state.user.id) return false;
  if(!(window.SB && SB.enabled() && SB.blockUser) || state.user.provider !== "supabase"){
    showToast(state.lang==="fr" ? "Blocage indisponible pour ce compte." : "Blocking is unavailable for this account.");
    return false;
  }
  if(!isBlockedUser(otherId)){
    if(!(await SB.blockUser(otherId, name))){
      showToast(state.lang==="fr" ? "Blocage impossible pour le moment. Réessayez." : "Could not block right now. Please try again.");
      return false;
    }
    blockedUsers.push({id:otherId, name:name || ""});
  }
  render();
  showToast(state.lang==="fr"
    ? "Utilisateur bloqué. Vous pouvez le débloquer depuis votre profil."
    : "User blocked. You can unblock them from your profile.");
  return true;
}

async function unblockUser(otherId){
  if(!(window.SB && SB.unblockUser) || !(await SB.unblockUser(otherId))){
    showToast(state.lang==="fr" ? "Déblocage impossible pour le moment. Réessayez." : "Could not unblock right now. Please try again.");
    return;
  }
  blockedUsers = blockedUsers.filter(b=>b.id !== otherId);
  render();
  openProfile();
  showToast(state.lang==="fr" ? "Utilisateur débloqué." : "User unblocked.");
}

function blockedUsersHTML(){
  if(!blockedUsers.length) return "";
  return `
    <section class="profile-section">
      <h3>${state.lang==="fr" ? "Utilisateurs bloqués" : "Blocked users"}</h3>
      ${blockedUsers.map(b=>`
        <div class="detail-actions">
          <span>${esc(b.name || (state.lang==="fr" ? "Utilisateur" : "User") + " #" + String(b.id).slice(0, 4))}</span>
          <button type="button" class="secondary-btn" data-click="unblockUser" data-click-args='${dataArgs([String(b.id)])}'>${state.lang==="fr" ? "Débloquer" : "Unblock"}</button>
        </div>`).join("")}
    </section>`;
}

function sellerReply(l){
  if(l.sold) return {fr:"Désolé, l'annonce est déjà vendue.", en:"Sorry, this listing is already sold."};
  if(l.reserved) return {fr:"Elle est réservée pour l'instant, mais je vous préviens si ça se libère.", en:"It is reserved for now, but I will let you know if it becomes available."};
  if(l.cat==="immo") return {fr:"Oui, c'est disponible. Vous voulez organiser une visite ?", en:"Yes, it is available. Would you like to arrange a viewing?"};
  if(l.cat==="locvoit" && !RENTAL_SERVICE_SUBS.has(l.sub)) return {fr:"Oui, la voiture est disponible. Vous la voulez pour quelles dates ?", en:"Yes, the car is available. What dates do you need it for?"};
  if(l.cat==="job") return {fr:"Merci pour votre message. Vous pouvez envoyer vos disponibilités ici.", en:"Thanks for your message. You can send your availability here."};
  if(l.cat==="serv") return {fr:"Oui, je suis disponible. Dites-moi la zone et le jour souhaité.", en:"Yes, I am available. Tell me the area and preferred day."};
  return {fr:t().instantReply, en:I18N.en.instantReply};
}

/* ================= BOÎTE DE RÉCEPTION (deux volets) ================= */
let inboxConvs = [];
// Users this account has blocked: [{id, name}]. Loaded from Supabase at sign-in.
let blockedUsers = [];
let activeConvKey = null;
const inboxDrafts = new Map();
function rememberInboxDraft(){
  const input = document.getElementById("msgrInput");
  if(activeConvKey && input) inboxDrafts.set(activeConvKey, input.value);
}
let inboxSearchTerm = "";

async function openMessages(){
  if(!state.user){ requireAccount("messages"); return; }
  if(window.SXM?.openWorkflow?.("messages")) return;
  openModal("messagesModal");
  const search = document.getElementById("msgrSearch");
  if(search) search.value = inboxSearchTerm;
  // Show the list already in memory at once; the fresh copy replaces it when it arrives.
  const rail = document.getElementById("msgrRail");
  if(inboxConvs.length) renderInboxRail();
  else if(rail) rail.innerHTML = `<p class="msgr-rail-empty">${state.lang==="fr" ? "Chargement des messages…" : "Loading messages…"}</p>`;
  await loadInbox();
}

// From a popup or the bell: Messages must come up in front of whatever window is already open.
async function openConversation(convKey){
  if(!window.SXM?.shell().nativeWorkflows) document.body.append(document.getElementById("messagesModal"));
  await openMessages();
  if(convKey && document.querySelector("#messagesModal.open")) openInboxThread(convKey);
}

function inboxAvatar(name){
  const parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
  const letters = parts.map(w=>w[0]).join("").slice(0,2);
  return (letters || "?").toUpperCase();
}

function inboxOtherLabel(conv, listing){
  if(conv.otherName) return conv.otherName;
  if(listing && conv.otherId && listing.sellerId && conv.otherId === listing.sellerId) return sellerName(listing);
  if(conv.otherId && state.user && listing && listing.sellerId === state.user.id){
    return (state.lang==="fr" ? "Acheteur" : "Buyer") + " #" + String(conv.otherId).slice(0, 4);
  }
  return listing ? sellerName(listing) : (state.lang==="fr" ? "Contact" : "Contact");
}

async function loadInbox(){
  const convs = [];
  if(!state.user) return;
  const userId = state.user.id;
  if(state.user.provider === "supabase"){
    let inbox = null;
    try{ if(window.SB && SB.enabled() && SB.fetchInbox) inbox = await SB.fetchInbox(); }catch(e){}
    if(state.user?.id !== userId) return;
    if(!inbox){
      showToast(state.lang==="fr" ? "Messagerie indisponible. Réessayez." : "Could not load messages. Please try again.");
      return;
    }
    if(inbox){
      refreshMessageBadge(inbox);
      inbox.forEach(conv=>{
        const l = L.find(x=>String(x.id) === String(conv.listingId));
        convs.push({
          key: conv.key, listingId: conv.listingId, otherId: conv.otherId,
          who: inboxOtherLabel(conv, l),
          title: l ? titleFor(l) : (state.lang==="fr" ? "Annonce" : "Listing"),
          preview: conv.lastBody || "", at: conv.lastAt || null,
          unread: Number(conv.unread) || 0, messages: conv.messages.slice(), real: true
        });
      });
    }
  }
  Object.entries(chatThreads).forEach(([id, thread])=>{
    if(state.user.provider === "supabase" || thread.real) return;
    if(convs.some(c=>String(c.listingId) === String(id))) return;
    const l = L.find(x=>idKey(x.id) === idKey(id));
    if(!l) return;
    const last = thread.messages[thread.messages.length - 1];
    convs.push({
      key: "local:" + id, listingId: id, otherId: null,
      who: thread.seller || sellerName(l), title: titleFor(l),
      preview: last ? (last[state.lang] || last.en || last.fr || last.text || "") : "",
      at: null, unread: 0, messages: thread.messages, real: false, local: true
    });
  });
  inboxConvs = convs;
  renderInboxRail();
  const visible = filteredInboxConvs();
  if(activeConvKey && visible.some(c=>c.key === activeConvKey)) openInboxThread(activeConvKey);
  else if(visible.length && window.matchMedia("(min-width: 641px)").matches) openInboxThread(visible[0].key);
  else inboxBack();
}

function filteredInboxConvs(){
  const term = inboxSearchTerm.trim().toLowerCase();
  if(!term) return inboxConvs;
  return inboxConvs.filter(c=>
    [c.who, c.title, c.preview].some(value=>String(value || "").toLowerCase().includes(term))
  );
}

function filterInbox(){
  const search = document.getElementById("msgrSearch");
  inboxSearchTerm = search ? search.value : "";
  const visible = filteredInboxConvs();
  if(activeConvKey && !visible.some(c=>c.key === activeConvKey)) inboxBack();
  renderInboxRail();
  if(visible.length && !activeConvKey && window.matchMedia("(min-width: 641px)").matches) openInboxThread(visible[0].key);
}

function renderInboxRail(){
  const rail = document.getElementById("msgrRail");
  if(!rail) return;
  const visible = filteredInboxConvs();
  const count = document.getElementById("msgrCount");
  const unread = document.getElementById("msgrUnread");
  const unreadTotal = inboxConvs.reduce((sum,c)=>sum + (Number(c.unread) || 0), 0);
  if(count) count.textContent = `${inboxConvs.length} ${state.lang==="fr" ? "conversation" : "conversation"}${inboxConvs.length > 1 ? "s" : ""}`;
  if(unread) unread.textContent = `${unreadTotal} ${state.lang==="fr" ? "non lus" : "unread"}`;
  if(!inboxConvs.length){
    rail.innerHTML = `<p class="msgr-rail-empty">${state.lang==="fr" ? "Aucune conversation pour l'instant. Quand un acheteur vous écrit, le message apparaît ici." : "No conversations yet. When a buyer messages you, it appears here."}</p>`;
    return;
  }
  if(!visible.length){
    rail.innerHTML = `<p class="msgr-rail-empty">${state.lang==="fr" ? "Aucune conversation trouvée." : "No conversation found."}</p>`;
    return;
  }
  rail.innerHTML = visible.map(c=>`
    <button type="button" class="msgr-item ${c.key === activeConvKey ? "active" : ""} ${c.unread ? "unread" : ""}" data-key="${esc(c.key)}" data-click="openInboxThread" data-click-args='${dataArgs(["__DATA__:key"])}'>
      <span class="msgr-ava">${esc(inboxAvatar(c.who))}</span>
      <span class="msgr-item-main">
        <b>${esc(c.who)}</b>
        <small>${esc(c.title)}</small>
        <span>${esc(c.preview)}</span>
      </span>
      <span class="msgr-item-side">
        <span class="msgr-item-time">${c.at ? new Date(c.at).toLocaleDateString(state.lang==="fr" ? "fr-FR" : "en-US", {day:"2-digit", month:"2-digit"}) : ""}</span>
        ${c.unread ? `<span class="msgr-dot" aria-label="${c.unread} ${state.lang==="fr" ? "non lus" : "unread"}">${c.unread > 99 ? "99+" : c.unread}</span>` : ""}
      </span>
    </button>`).join("");
}

function renderInboxLog(conv){
  const log = document.getElementById("msgrLog");
  if(!log) return;
  const rows = conv.real
    ? conv.messages.map(m=>bubbleRowHTML(sbMsgToBubble(m), conv.who)).join("")
    : conv.messages.map(m=>bubbleRowHTML(m, conv.who)).join("");
  log.innerHTML = rows || `<p class="msgr-log-empty">${state.lang==="fr" ? "Pas encore de message." : "No messages yet."}</p>`;
  log.scrollTop = log.scrollHeight;
}

async function openInboxThread(key){
  const conv = inboxConvs.find(x=>x.key === key);
  if(!conv) return;
  if(activeConvKey !== key){
    rememberInboxDraft();
    const composer = document.getElementById("msgrInput");
    if(composer) composer.value = inboxDrafts.get(key) || "";
  }
  activeConvKey = key;
  document.getElementById("msgrEmpty").hidden = true;
  document.getElementById("msgrThread").hidden = false;
  document.getElementById("messengerBody")?.classList.add("show-thread");
  document.getElementById("msgrOther").textContent = conv.who;
  document.getElementById("msgrListing").textContent = conv.title;
  renderMessengerLimit(conv);
  const openBtn = document.getElementById("msgrOpenListing");
  if(openBtn){
    const hasListing = conv.listingId && String(conv.listingId) !== "0";
    openBtn.hidden = !hasListing;
    openBtn.onclick = hasListing ? ()=>{ closeModal("messagesModal"); openListing(conv.listingId); } : null;
  }
  const blockBtn = document.getElementById("msgrBlock");
  if(blockBtn){
    const canBlock = !!(conv.real && conv.otherId);
    blockBtn.hidden = !canBlock;
    blockBtn.textContent = t().chatBlock;
    blockBtn.onclick = canBlock ? async ()=>{ if(await blockUser(conv.otherId, conv.who)){ activeConvKey = null; await loadInbox(); } } : null;
  }
  renderInboxLog(conv);
  renderInboxRail();
  if(conv.real && conv.unread && window.SB && SB.markConversationRead){
    const userId = state.user?.id;
    let done = 0;
    try{ done = await SB.markConversationRead(conv.messages); }catch(e){}
    if(state.user?.id !== userId) return;
    if(done){
      setUnreadMessageCount(Math.max(0, unreadMessageCount - done));
      conv.unread = conv.messages.filter(m=>m.recipient_id === state.user.id && !m.read).length;
      renderInboxRail();
    }
  }
  const input = document.getElementById("msgrInput");
  if(input){ input.disabled = false; input.focus(); }
}

function inboxBack(){
  rememberInboxDraft();
  activeConvKey = null;
  const input = document.getElementById("msgrInput");
  if(input) input.value = "";
  document.getElementById("messengerBody")?.classList.remove("show-thread");
  const thread = document.getElementById("msgrThread");
  const empty = document.getElementById("msgrEmpty");
  if(thread) thread.hidden = true;
  if(empty) empty.hidden = false;
  renderInboxRail();
}

async function sendInboxMessage(e){
  if(e) e.preventDefault();
  const conv = inboxConvs.find(x=>x.key === activeConvKey);
  const input = document.getElementById("msgrInput");
  if(!conv || !input) return false;
  const text = input.value.trim();
  if(!text) return false;
  if(conv.real || state.user?.provider === "supabase"){
    const pending = showPendingBubble(document.getElementById("msgrLog"), text);
    const sent = await sendConfirmedMessage(input, { listingId: conv.listingId, recipientId: conv.otherId, body: text, senderName: state.user?.name }, () => activeConvKey === conv.key);
    pending?.remove();
    if(!sent){ if(activeConvKey === conv.key) renderInboxLog(conv); return false; }
    if(activeConvKey !== conv.key && (inboxDrafts.get(conv.key) || "").trim() === text) inboxDrafts.delete(conv.key);
    conv.messages.push(sent);
    conv.preview = text;
    conv.at = sent.created_at;
    const rt = chatThreads[conv.listingId];
    if(rt){ rt.messages.push(sbMsgToBubble(sent)); rt.updated = state.lang==="fr" ? "maintenant" : "now"; }
  }else{
    input.value = "";
    const rt = threadFor(conv.listingId);
    rt.messages.push({ who:"buyer", fr:text, en:text, at:state.lang==="fr" ? "maintenant" : "now" });
    rt.updated = state.lang==="fr" ? "maintenant" : "now";
    conv.messages = rt.messages;
    conv.preview = text;
    persistState();
  }
  if(activeConvKey === conv.key) renderInboxLog(conv);
  renderInboxRail();
  return false;
}

Object.assign(window, { openInboxThread, sendInboxMessage, inboxBack, filterInbox });

function openProfile(){
  if(!state.user){
    requireAccount("profile");
    showToast(t().profileRequired);
    return;
  }
  profileEditOpen = false;
  renderProfile();
  openModal("profileModal");
}

function openBoostInfo(){
  openModal("boostModal");
}

function openPricingInfo(){
  openBoostInfo();
}

async function startBoostFlow(){
  closeModal("boostModal");
  if(androidPurchaseBlocked()) return;
  if(!state.user){
    requireAccount("boost");
    showToast(t().boostLoginRequired);
    return;
  }
  if(hasActiveProSubscription(state.user)){
    const applied = await applyAutomaticIncludedBoosts();
    if(!applied){
      showToast(state.lang === "fr"
        ? `Vos boosts inclus sont automatiques (${autoBoostUsedCountFor(state.user)} / ${includedBoostLimitFor(state.user)} ce mois).`
        : `Your included boosts are automatic (${autoBoostUsedCountFor(state.user)} / ${includedBoostLimitFor(state.user)} this month).`);
    }
    render();
    return;
  }
  if(!userListingCount()){
    showToast(t().boostNoListings);
    openPostModal();
    return;
  }
  const own = L.filter(l=>isOwnListing(l) && !l.sold);
  if(own.length === 1){
    openBoostCheckout(own[0].id);
    return;
  }
  openProfile();
  showToast(t().boostChooseListing);
}

function openBoostCheckout(id, event){
  if(event) event.stopPropagation();
  if(androidPurchaseBlocked()) return;
  const l = L.find(x=>idKey(x.id) === idKey(id));
  if(!l) return;
  if(!state.user || !isOwnListing(l)){
    requireAccount("boost");
    showToast(t().boostLoginRequired);
    return;
  }
  if(hasActiveProSubscription(state.user)){
    applyAutomaticIncludedBoosts().then(applied=>{
      if(!applied){
        showToast(state.lang === "fr"
          ? `Vos boosts inclus sont automatiques (${autoBoostUsedCountFor(state.user)} / ${includedBoostLimitFor(state.user)} ce mois).`
          : `Your included boosts are automatic (${autoBoostUsedCountFor(state.user)} / ${includedBoostLimitFor(state.user)} this month).`);
      }
      render();
    });
    return;
  }
  pendingBoostListingId = id;
  pendingBoostDays = l.boost?.days || 7;
  const title = document.getElementById("boostListingTitle");
  if(title) title.textContent = titleFor(l);
  selectBoostPlan(pendingBoostDays);
  closeModal("profileModal");
  closeModal("detailModal");
  openModal("boostCheckoutModal");
}

function selectBoostPlan(days, btn){
  pendingBoostDays = days;
  document.querySelectorAll("#boostCheckoutModal .boost-plan-choice").forEach(choice=>{
    if(btn){ choice.setAttribute("aria-pressed", choice === btn); return; }
    // Called without a button (e.g. pre-selecting a plan when the checkout
    // modal opens programmatically) -- match by the days encoded in
    // data-click-args instead of the onclick attribute, which no longer
    // exists since inline handlers were replaced with delegated dispatch.
    let matches = false;
    try {
      const args = JSON.parse(choice.getAttribute("data-click-args") || "[]");
      matches = args[0] === days;
    } catch(e){ /* ignore */ }
    choice.setAttribute("aria-pressed", matches);
  });
  const amount = document.getElementById("boostCheckoutAmount");
  if(amount) amount.textContent = boostPlan(days).label;
  if(window.SXM) SXM.refreshPrices();
}

async function confirmListingBoost(e){
  e.preventDefault();
  if(androidPurchaseBlocked()) return false;
  if(window.SXM && SXM.isIOS()){
    if(await SXM.buy("boost-" + pendingBoostDays, pendingBoostListingId)){ closeModal("boostCheckoutModal"); showToast(t().boostSuccess); }
    return false;
  }
  if(!isLocalDevHost() || (window.SB && SB.enabled() && state.user?.provider === "supabase")){
    // Paid on Stripe's page; the webhook boosts the listing once payment is confirmed.
    const checkout = state.user?.provider === "supabase" && window.SB && SB.createBoostCheckout
      ? await SB.createBoostCheckout(pendingBoostListingId, pendingBoostDays) : null;
    if(checkout?.data?.url){ location.assign(checkout.data.url); return false; }
    showToast(state.lang === "fr" ? "Achat de boost indisponible pour le moment." : "Boost purchase is currently unavailable.");
    return false;
  }
  const l = L.find(x=>idKey(x.id) === idKey(pendingBoostListingId));
  if(!l) return false;
  const plan = boostPlan(pendingBoostDays);
  l.boosted = true;
  l.feat = true;
  l.boost = {
    days:pendingBoostDays,
    eur:plan.eur,
    usd:plan.usd,
    paid:true,
    startedAt:new Date().toISOString()
  };
  persistState();
  closeModal("boostCheckoutModal");
  render();
  showToast(t().boostSuccess);
  setTimeout(()=>openListing(l.id), 180);
  return false;
}

// Automatic-renewal disclosure shown right above the subscribe button
// (California ARL / FTC ROSCA / French Code de la consommation): price,
// billing period, that it renews until cancelled, and how to cancel.
// Rebuilt on every open so the price always matches the selected plan.
function renewalDisclosure(plan, price=accountPlan(plan).price){
  const store = !!(window.SXM && SXM.isStore());
  const storeName = window.SXM && SXM.isAndroid() ? "Google Play" : "Apple";
  if(state.lang === "fr"){
    return `Votre abonnement ${planLabel(plan)} coûte ${price.replace(/\s*\/\s*(month|mois)\b/i, " par mois")} et se renouvelle automatiquement chaque mois, au même prix, jusqu'à ce que vous l'annuliez. `
      + (store
        ? `Annulez à tout moment dans les réglages ${storeName} > Abonnements, au moins 24 h avant la date de renouvellement. `
        : "Annulez à tout moment en ligne depuis Profil > Gérer / annuler ; l'annulation prend effet à la fin de la période payée. ")
      + "Pas de remboursement pour la période en cours.";
  }
  return `Your ${planLabel(plan)} subscription costs ${price.replace(/\s*\/\s*(month|mois)\b/i, " per month")} and renews automatically every month at the same price until you cancel. `
    + (store
      ? `Cancel anytime in ${storeName} subscription settings, at least 24 hours before the renewal date. `
      : "Cancel anytime online from Profile > Manage / cancel; cancellation takes effect at the end of the paid period. ")
    + "No refund for the current period.";
}

function openPaymentModal({existingUser=false, plan=null, after=null} = {}){
  pendingPaymentExistingUser = existingUser;
  pendingAfterPayment = after;
  const selectedPlan = plan || pendingProSignup?.accountPlan || state.user?.accountPlan || "pro-starter";
  pendingSelectedProPlan = selectedPlan;
  document.getElementById("paymentPlanName").textContent = planLabel(selectedPlan);
  document.getElementById("paymentPlanPrice").textContent = planPriceLabel(selectedPlan);
  document.getElementById("paymentPlanText").textContent = t().paymentPlanText;
  document.getElementById("paymentRenewalTerms").textContent = renewalDisclosure(selectedPlan);
  openModal("paymentModal");
}

function chooseProPlan(plan){
  if(!ACCOUNT_PLANS[plan] || !isPaidPlan(plan)) return;
  closeModal("boostModal");
  sessionStorage.setItem("bst-selected-pro-plan", plan);
  if(!state.user){
    requireAccount(`pro-plan:${plan}`);
    showToast(state.lang === "fr" ? "Connectez-vous pour continuer avec ce plan." : "Log in to continue with this plan.");
    return;
  }
  sessionStorage.removeItem("bst-selected-pro-plan");
  openPaymentModal({existingUser:true, plan});
}

function cancelPaymentFlow(){
  pendingProSignup = null;
  pendingPaymentExistingUser = false;
  pendingAfterPayment = null;
  pendingSelectedProPlan = null;
  closeModal("paymentModal");
}

// Editing one's own name (and company name, for a business account).
let profileEditOpen = false;
function toggleProfileEdit(){
  profileEditOpen = !profileEditOpen;
  renderProfile();
  if(profileEditOpen) document.getElementById("pfEditName")?.focus();
}
function profileEditFormHTML(user){
  const fr = state.lang === "fr";
  const business = user.accountType === "business";
  return `
    <form class="pf-edit" data-submit="saveProfileEdit" data-submit-args='${dataArgs(["__EVENT__"])}'>
      <label for="pfEditName">${fr ? "Nom" : "Name"}</label>
      <input id="pfEditName" type="text" required minlength="2" maxlength="80" autocomplete="name" value="${esc(user.name || "")}">
      ${business ? `
      <label for="pfEditBusiness">${fr ? "Nom de l'entreprise (facultatif)" : "Business name (optional)"}</label>
      <input id="pfEditBusiness" type="text" maxlength="120" autocomplete="organization" value="${esc(user.businessName || "")}">
      <p class="pf-edit-note">${fr ? "S'il est rempli, c'est ce nom qui s'affiche sur vos annonces." : "When filled in, this is the name shown on your listings."}</p>
      <label for="pfEditWebsite">${fr ? "Site internet (facultatif)" : "Website (optional)"}</label>
      <input id="pfEditWebsite" type="text" inputmode="url" autocapitalize="none" maxlength="300" autocomplete="url" placeholder="${fr ? "Ex. mon-entreprise.com" : "E.g. my-business.com"}" value="${esc(user.businessWebsite || "")}">
      <p class="pf-edit-note">${fr ? "Un bouton vers votre site s'affiche sur toutes vos annonces Pro." : "A button to your website shows on all your Pro listings."}</p>
      <label>${fr ? "Logo (facultatif)" : "Logo (optional)"}</label>
      <div class="pf-logo-row">
        ${user.businessLogo ? `<img class="pf-logo-preview" src="${esc(user.businessLogo)}" alt="">` : ""}
        <button type="button" data-click="triggerBusinessLogoInput">${user.businessLogo ? (fr ? "Changer le logo" : "Change logo") : (fr ? "Ajouter un logo" : "Upload logo")}</button>
        ${user.businessLogo ? `<button type="button" data-click="removeBusinessLogo">${fr ? "Retirer" : "Remove"}</button>` : ""}
        <input type="file" id="businessLogoInput" accept="image/jpeg,image/png,image/webp" hidden data-change="handleBusinessLogoChange" data-change-args='${dataArgs(["__THIS__"])}'>
      </div>
      <p class="pf-edit-note">${fr ? "Avec un plan Pro actif, votre logo apparaît sur vos annonces." : "With an active Pro plan, your logo shows on your listings."}</p>` : ""}
      <p class="pf-edit-error" id="pfEditError" role="alert"></p>
      <div class="pf-edit-actions">
        <button type="submit" class="primary">${fr ? "Enregistrer" : "Save"}</button>
        <button type="button" data-click="toggleProfileEdit">${fr ? "Annuler" : "Cancel"}</button>
      </div>
    </form>`;
}
function triggerBusinessLogoInput(){ document.getElementById("businessLogoInput")?.click(); }
async function handleBusinessLogoChange(input){
  const file = input?.files?.[0];
  if(input) input.value = "";
  if(!file || !state.user || state.user.provider !== "supabase") return;
  const fr = state.lang === "fr";
  const userId = state.user.id;
  showToast(fr ? "Envoi du logo…" : "Uploading logo…");
  let blob = null;
  try { blob = window.ImgUtils ? (await ImgUtils.compressForListing(file, { maxEdge:400, quality:0.85 })).file : file; } catch(err){}
  const url = blob && await SB.uploadBusinessLogo(blob);
  const row = url ? await SB.upsertProfile({ business_logo: url }).catch(()=>null) : null;
  if(state.user?.id !== userId) return;
  if(!row){ showToast(fr ? "Le logo n'a pas pu être enregistré. Essayez une autre image (JPG ou PNG)." : "The logo could not be saved. Try another image (JPG or PNG)."); return; }
  state.user.businessLogo = url;
  persistState();
  renderProfile();
  showToast(fr ? "Logo enregistré." : "Logo saved.");
}
async function removeBusinessLogo(){
  if(!state.user || state.user.provider !== "supabase") return;
  const fr = state.lang === "fr";
  const row = await SB.upsertProfile({ business_logo: null }).catch(()=>null);
  if(!row){ showToast(fr ? "Réessayez." : "Please try again."); return; }
  state.user.businessLogo = "";
  persistState();
  renderProfile();
}
async function saveProfileEdit(e){
  e.preventDefault();
  const fr = state.lang === "fr";
  const error = document.getElementById("pfEditError");
  const name = document.getElementById("pfEditName").value.trim().replace(/\s+/g, " ");
  const businessInput = document.getElementById("pfEditBusiness");
  const businessName = businessInput ? businessInput.value.trim().replace(/\s+/g, " ") : (state.user.businessName || "");
  if(name.length < 2){
    error.textContent = fr ? "Indiquez un nom d'au moins 2 caractères." : "Enter a name of at least 2 characters.";
    return false;
  }
  const websiteText = document.getElementById("pfEditWebsite")?.value.trim() || "";
  const website = websiteUrl(websiteText);
  if(websiteText && !website){
    error.textContent = fr ? "Vérifiez l'adresse du site, par exemple mon-entreprise.com." : "Check the website address, for example my-business.com.";
    return false;
  }
  const userId = state.user.id;
  if(state.user.provider === "supabase"){
    const submit = e.target.querySelector("button[type=submit]");
    if(submit) submit.disabled = true;
    let row = null;
    try { row = await SB.upsertProfile({ name, business_name: businessName || null, ...(businessInput ? { business_website: website || null } : {}) }); } catch(err){}
    if(submit) submit.disabled = false;
    if(state.user?.id !== userId) return false;
    if(!row){
      error.textContent = /reserved/i.test(SB.lastProfileError || "")
        ? (fr ? "Ce nom est réservé à l'équipe Buy Sell Trade SXM. Choisissez un autre nom." : "This name is reserved for the Buy Sell Trade SXM team. Please choose another name.")
        : (fr ? "Enregistrement non confirmé. Réessayez." : "Save not confirmed. Please try again.");
      return false;
    }
    state.user.name = row.name || name;
    state.user.businessName = row.business_name || "";
    if(businessInput) state.user.businessWebsite = row.business_website || "";
    try { await SB.refreshOwnListingSellerName(state.user.businessName || state.user.name); } catch(err){}
    if(state.user?.id !== userId) return false;
  } else {
    state.user.name = name;
    state.user.businessName = businessName;
    if(businessInput) state.user.businessWebsite = website;
    const stored = usersByEmail[(state.user.email || "").toLowerCase()];
    if(stored){ stored.name = name; stored.businessName = businessName; stored.businessWebsite = website; }
  }
  if(!state.user.avatarUrl) state.user.avatar = initials(state.user.name, state.user.email);
  const displayName = state.user.businessName || state.user.name;
  L.forEach(l=>{ if(isOwnListing(l)) l.sellerName = displayName; });
  profileEditOpen = false;
  persistState();
  render();
  renderProfile();
  showToast(fr ? "Profil mis à jour." : "Profile updated.");
  return false;
}

function renderProfile(){
  const user = normalizeUser(state.user);
  state.user = user;
  const own = L.filter(l=>l.ownerId === user.id);
  const joined = new Date(user.memberSince).toLocaleDateString(state.lang==="fr" ? "fr-FR" : "en-US", {
    month:"short", year:"numeric"
  });
  const body = document.getElementById("profileBody");
  const displayName = user.businessName || user.name;
  const isBusiness = user.accountType === "business";
  const proActive = hasActiveProSubscription(user);
  const fr = state.lang === "fr";
  const row = (label, attrs, extra = "") => `<button type="button" class="pf-row ${extra}" ${attrs}><b>${label}</b></button>`;
  const canInstall = !(window.bstIsInstalled ? bstIsInstalled() : (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches));
  body.innerHTML = `
    <section class="pf-id">
      <div class="profile-avatar-wrap">
        <div class="profile-avatar">${avatarHTML(user)}</div>
        <button type="button" class="avatar-edit-btn" data-click="triggerAvatarFileInput" aria-label="${t().changePhoto}" title="${t().changePhoto}">📷</button>
        <input type="file" id="avatarFileInput" accept="image/*" hidden data-change="handleAvatarChange" data-change-args='${dataArgs(["__THIS__"])}'>
      </div>
      <div>
        <h3>${esc(displayName)}</h3>
        <p>${esc(user.email)}</p>
        <p>${t().memberSince} ${joined}</p>
        ${profileEditOpen ? "" : `<button type="button" class="pf-link" data-click="toggleProfileEdit">${fr ? "Modifier mon profil" : "Edit my profile"}</button>`}
        <div class="pf-chips">
          ${state.user.provider === "supabase" && state.user.verifiedEmail ? `<button type="button" data-click="showTrustInfo" data-click-args='${dataArgs(['email'])}'>${t().verifiedEmail}</button>` : ""}
          ${proActive ? `<button type="button" data-click="showTrustInfo" data-click-args='${dataArgs(['pro'])}'>${fr ? "Compte Pro" : "Pro account"}</button>` : ""}
        </div>
        ${businessContactHTML(user)}
      </div>
    </section>
    ${profileEditOpen ? profileEditFormHTML(user) : ""}
    ${isAdminUser(user) && window.AdminConsole ? AdminConsole.profileCard() : ""}
    <div class="pf-stats">
      <button type="button" data-click="openProfileStat" data-click-args='${dataArgs(['listings'])}'><b>${own.length}</b><span>${t().activeListings}</span></button>
      <button type="button" data-click="openProfileStat" data-click-args='${dataArgs(['saved'])}'><b>${state.favs.size}</b><span>${t().savedItems}</span></button>
      <button type="button" class="pf-msg-stat" data-click="openProfileStat" data-click-args='${dataArgs(['messages'])}' aria-label="${t().conversations}${unreadMessageCount ? ` · ${unreadMessageCount} ${state.lang==="fr" ? "non lu(s)" : "unread"}` : ""}"><b class="pf-msg-count">${profileConversationCount()}</b><span>${t().conversations}</span><i class="pf-msg-dot" aria-hidden="true"${unreadMessageCount ? "" : " hidden"}>${unreadMessageCount > 99 ? "99+" : unreadMessageCount}</i></button>
    </div>
    ${pushCardHTML()}
    ${proTrialOfferHTML(user)}
    ${subscriptionDashboardHTML(user, own)}
    ${businessWorkspaceHTML()}
    <div class="pf-group pf-gap">
      ${row(t().postAd, 'data-click="closeProfileModalThenPostModal"')}
      ${row(fr ? "Répondre aux acheteurs" : "Reply to buyers", 'data-click="closeProfileModalThenMessages"')}
      ${row(t().boostCta, 'data-click="closeProfileModalThenBoostInfo"')}
      ${row(fr ? "Suivre mes favoris" : "Watch saved items", 'data-click="scrollFavsThenCloseProfileModal"')}
      ${canInstall ? row(fr ? "Installer l'application" : "Install the app", 'data-click="handleInstallAppClick"') : ""}
    </div>
    ${own.length ? `
    <h3 class="pf-label">${t().profileListings}</h3>
    <div class="mini-listing">${own.map(l=>miniListingHTML(l)).join("")}</div>` : ""}
    ${storeRateRowHTML(fr)}
    ${blockedUsersHTML()}
    <div class="pf-group pf-gap">
      ${window.SXM && SXM.isStore() ? row(fr ? "Restaurer les achats" : "Restore purchases", "data-apple-restore") + (isBusiness ? "" : row(fr ? `Gérer les abonnements ${SXM.isAndroid() ? "Google Play" : "Apple"}` : `Manage ${SXM.isAndroid() ? "Google Play" : "Apple"} subscriptions`, "data-apple-manage")) : ""}
      ${row(t().logoutLabel, 'data-click="logoutUser"', "plain logout")}
    </div>
    <button type="button" class="pf-delete-account" data-click="deleteMyAccountConfirmed">${t().deleteAccountLabel}</button>`;
  refreshPushCard();
  persistState();
}

// Under "My listings" in the store apps (owner 2026-12-22): opens this app's own store page to rate it.
function storeRateRowHTML(fr){
  if(!(window.SXM && SXM.isStore())) return "";
  const url = SXM.isAndroid() ? "https://play.google.com/store/apps/details?id=com.korekdigitalmarketing.buyselltradesxm"
    : "https://apps.apple.com/app/id6809964445?action=write-review";
  const label = fr ? `Notez-nous sur ${SXM.isAndroid() ? "Google Play" : "l'App Store"}` : `Rate us on ${SXM.isAndroid() ? "Google Play" : "the App Store"}`;
  return `<div class="pf-group pf-gap"><a class="pf-row pf-rate" href="${url}" target="_blank" rel="noopener"><b><span class="pf-stars" aria-hidden="true">★★★★★</span> ${label}</b></a></div>`;
}

function subscriptionDashboardHTML(user, own){
  const isBusiness = user.accountType === "business";
  const proActive = hasActiveProSubscription(user);
  const complimentary = hasComplimentaryOwnerPlan(user);
  const fr = state.lang === "fr";
  const limit = listingLimitFor(user);
  const used = publicationUsageCountFor(user);
  const quota = Number.isFinite(limit) ? `${used} / ${limit}` : `${used} / ${fr ? "Illimité" : "Unlimited"}`;
  const filled = Number.isFinite(limit) && limit > 0 ? Math.min(100, Math.round(used / limit * 100)) : null;
  const periodEnd = subscriptionPeriodEndFor(user);
  const renewal = complimentary ? (fr ? "Sans expiration" : "No expiration") : isBusiness
    ? (periodEnd ? formatProfileDate(periodEnd) : (fr ? "Après connexion Stripe" : "After Stripe setup"))
    : (fr ? "Le 1er du mois" : "1st of the month");
  const statusClass = proActive || !isBusiness ? "active" : "pending";
  const statusText = complimentary ? (fr ? "Accès propriétaire offert" : "Complimentary owner access") : proTrialActive(user) ? (fr ? "Essai gratuit" : "Free trial") : subscriptionStatusLabel(user);
  const kv = (label, value) => `<div class="pf-kv"><span>${label}</span><b>${value}</b></div>`;
  return `
    <h3 class="pf-label">${fr ? "Mon abonnement" : "My subscription"}</h3>
    <section class="pf-group">
      <div class="pf-plan">
        <div>
          <b>${esc(planLabel(user.accountPlan))}</b>${complimentary ? `<small>${fr ? "Offert — aucun paiement" : "Complimentary — no payment"}</small>` : isBusiness && !proTrialActive(user) && !(window.SXM && SXM.isIOS()) ? `<small>${esc(planPriceLabel(user.accountPlan))}</small>` : ""}
          <div class="subscription-badges"><span class="${statusClass}">${esc(statusText)}</span></div>
        </div>
      ${complimentary ? "" : `<button type="button" class="pf-link" data-click="closeProfileModalThenPricing">${fr ? "Changer de plan" : "Change plan"}</button>`}
      </div>
      ${isBusiness && !proActive ? `<p class="pf-note">${fr ? "Paiement requis avant publication Pro." : "Payment is required before Pro publishing."}</p>` : ""}
      <div class="pf-usage">
        ${kv(isBusiness ? (fr ? "Annonces actives" : "Active listings") : (fr ? "Annonces ce mois" : "Listings this month"), quota)}
        ${filled === null ? "" : `<div class="pf-meter"><i style="width:${filled}%"></i></div>`}
      </div>
      ${kv(complimentary ? (fr ? "Validité" : "Validity") : isBusiness ? (proTrialActive(user) ? (fr ? "Fin de l’essai" : "Trial ends") : (fr ? "Renouvellement" : "Renewal")) : (fr ? "Remise à zéro" : "Resets on"), esc(renewal))}
      ${isBusiness ? kv(fr ? "Boosts auto ce mois" : "Auto boosts this month", `${autoBoostUsedCountFor(user)} / ${includedBoostLimitFor(user)}`) : ""}
      ${isBusiness && !complimentary && !proTrialActive(user) ? `<button type="button" class="pf-row" data-click="manageSubscription"><b>${fr ? "Gérer / annuler" : "Manage / cancel"}</b></button>` : ""}
    </section>`;
}

// Profile "My listings": the listing page's owner actions, one tap each, without opening the listing.
function miniManageHTML(l){
  if(!isOwnListing(l)) return "";
  const p = idKey(l.id), fr = state.lang==="fr";
  const btn = (fn, args, label, cls = "") =>
    `<button type="button" class="mini-btn ${cls}" data-click="${fn}" data-click-args='${dataArgs([p, ...args, "__EVENT__"])}'>${label}</button>`;
  if(listingIsSold(l)) return btn("setOwnListingSold", [false], fr ? "Remettre en vente" : "Relist")
    + btn("deleteOwnListing", [], fr ? "Supprimer" : "Delete", "danger");
  return btn("setOwnListingSold", [true], fr ? "Vendu" : "Sold", "sold")
    + btn("setOwnListingReserved", [!l.reserved], l.reserved ? (fr ? "Disponible" : "Available") : (fr ? "Réservé" : "Reserved"))
    + btn("closeProfileModalThenEditListing", [], fr ? "Modifier" : "Edit")
    + btn("deleteOwnListing", [], fr ? "Supprimer" : "Delete", "danger");
}
function closeProfileModalThenEditListing(id, e){ closeModal("profileModal"); openEditListing(id, e); }
function refreshOpenProfile(){ if(document.querySelector("#profileModal.open")) renderProfile(); }

function miniListingHTML(l){
  const idParam = idKey(l.id);
  const profile = postFieldProfile(l.cat, l.sub || "");
  const media = cardMediaFor(l);
  const status = l.sold ? t().sold : l.reserved ? t().reserved : state.lang==="fr" ? "Active" : "Active";
  return `
    <div class="mini-row ${profile.photos ? "" : "no-media"}">
      ${profile.photos ? `<img src="${esc(media.img)}" alt="" loading="lazy">` : ""}
      <button type="button" class="mini-main" data-click="closeProfileModalThenOpenListing" data-click-args='${dataArgs([idParam])}'>
        <b>${esc(titleFor(l))}</b><br><small>${listingLocationHTML(l.area)}${profile.price ? " · " + listingPriceHTML(l).replace(/<[^>]*>/g," ") : ""}</small>
      </button>
      <div class="mini-actions">
        <small>${status}</small>
        ${l.sold || hasActiveProSubscription(state.user) ? "" : `<button type="button" class="secondary-btn" data-click="openBoostCheckout" data-click-args='${dataArgs([idParam, "__EVENT__"])}'>${t().boostCta}</button>`}
      </div>
      <div class="mini-manage">${miniManageHTML(l)}</div>
    </div>`;
}

// Serialize destructive account exits per session, including logout vs deletion.
const pendingAccountExits = new Set();
async function logoutUser(){
  if(!state.user) return;
  const userId = state.user.id;
  const revision = authProjectionRevision;
  const key = JSON.stringify([revision, userId]);
  if(pendingAccountExits.has(key)) return;
  pendingAccountExits.add(key);
  const current = ()=>state.user?.id === userId && authProjectionRevision === revision;
  try {
    if(window.Push && Push.disable && state.user && state.user.provider === "supabase"){
      try { await Push.disable(); } catch(e){}
    }
    if(!current()) return;
    if(state.user?.provider === "supabase"){
      try{
        if(!(window.SB && SB.enabled() && SB.signOut)) throw new Error("Auth service unavailable");
        const result = await SB.signOut();
        // Auth may have already delivered this operation's signed-out event.
        if(!current() && !(state.user === null && authProjectionRevision === revision + 1)) return;
        if(!result || result.error) throw new Error("Sign-out not confirmed");
      }catch(e){
        if(!current()) return;
        showToast(state.lang==="fr" ? "Déconnexion non confirmée. Réessayez." : "Sign-out could not be confirmed. Please try again.");
        return;
      }
    }
    clearAccountMessaging();
    state.user = null;
    persistState();
    closeModal("profileModal");
    render();
    showToast(state.lang==="fr" ? "Déconnecté" : "Logged out");
  } finally {
    pendingAccountExits.delete(key);
  }
}

// Self-service account deletion (GDPR right to erasure). Local-only demo
// accounts have no server row to delete, so this just signs the demo user
// out locally -- real deletion only applies to actual Supabase accounts.
async function deleteMyAccountConfirmed(){
  if(!state.user) return;
  const userId = state.user.id;
  const revision = authProjectionRevision;
  const key = JSON.stringify([revision, userId]);
  if(pendingAccountExits.has(key)) return;
  const current = ()=>state.user?.id === userId && authProjectionRevision === revision;
  if(window.SXM && SXM.isIOS()) alert(state.lang === "fr" ? "La suppression du compte ne résilie pas un abonnement Apple. Vous pouvez le résilier avec le bouton Gérer les abonnements Apple du profil." : "Deleting your account does not cancel an Apple subscription. You can cancel it using Manage Apple subscriptions in your profile.");
  if(!confirm(state.lang==="fr"
    ? "Supprimer définitivement votre compte ? Vos messages seront supprimés et vos annonces resteront visibles sans vendeur associé. Cette action est irréversible."
    : "Permanently delete your account? Your messages will be deleted and your listings will remain visible without an associated seller. This cannot be undone.")) return;

  if(state.user.provider !== "supabase"){
    showToast(state.lang==="fr" ? "Compte de démonstration : rien à supprimer côté serveur." : "Demo account: nothing to delete server-side.");
    await logoutUser();
    return;
  }

  pendingAccountExits.add(key);
  try {
    let res;
    try{ if(window.SB && SB.enabled() && SB.deleteMyAccount) res = await SB.deleteMyAccount(); }catch(e){}
    if(!current()) return;
    if(res && res.ok){
      if(window.Push && Push.disable){ try { await Push.disable(); } catch(e){} }
      if(!current()) return;
      try { await SB.signOut(); } catch(e){}
      if(!current() && !(state.user === null && authProjectionRevision === revision + 1)) return;
      clearAccountMessaging();
      state.user = null;
      persistState();
      closeModal("profileModal");
      render();
      showToast(state.lang==="fr" ? "Votre compte a été supprimé." : "Your account has been deleted.");
    } else {
      // The server refuses to delete while a Stripe subscription cannot be
      // cancelled (it would keep billing with no account left to cancel from).
      showToast(hasActiveProSubscription(state.user)
        ? (state.lang==="fr" ? "Suppression impossible : annulez d'abord votre abonnement (Profil > Gérer / annuler), puis réessayez." : "Could not delete: cancel your subscription first (Profile > Manage / cancel), then try again.")
        : (state.lang==="fr" ? "Échec de la suppression : " : "Deletion failed: ") + (res && res.error ? res.error : "?"));
    }
  } finally {
    pendingAccountExits.delete(key);
  }
}

function requireAccount(action){
  pendingAuthAction = action;
  document.getElementById("createAccountError").textContent = "";
  document.getElementById("loginError").textContent = "";
  if(!pendingSignupOtp && !state.user){
    pendingSignupOtp = restorePendingSignup();
    if(pendingSignupOtp){
      showSignupOtpStep(true);
      document.getElementById("signupOtpCode").value = "";
      document.getElementById("signupOtpError").textContent = state.lang === "fr"
        ? `Entrez le code envoyé à ${pendingSignupOtp.email}, ou demandez-en un nouveau.`
        : `Enter the code sent to ${pendingSignupOtp.email}, or request a new one.`;
    }
  }
  openModal("accountModal");
}

function requestListingLogin(id){
  closeModal("detailModal");
  requireAccount(`listing:${id}`);
}

function completeAuth(){
  const action = pendingAuthAction;
  pendingAuthAction = null;
  closeModal("accountModal");
  render();
  if(action === "post") openPostModal();
  else if(action === "profile") openProfile();
  else if(action === "messages") openMessages();
  else if(action === "search-alerts") window.SearchAlerts?.open();
  else if(action === "search-alerts-email") window.SearchAlerts?.open({ email: true });
  else if(action === "followed-sellers") window.SellerFollows?.open();
  else if(action?.startsWith("follow:")) window.SellerFollows?.follow(action.slice("follow:".length));
  else if(action?.startsWith("native-contact:")) window.SXM?.openWorkflow?.("messages", action.slice("native-contact:".length));
  else if(action === "boost") startBoostFlow();
  else if(action === "admin") openAdmin();
  else if(action?.startsWith("pro-plan:")) openPaymentModal({existingUser:true, plan:action.slice("pro-plan:".length)});
  else if(action?.startsWith("listing:")) openListing(action.slice("listing:".length));
}

function ensureAdminReports(){
  if(window.SB && SB.enabled() && state.user?.provider === "supabase") return;
  if(adminReports.length) return;
  const picks = L.filter(l=>[4,10,20].includes(Number(l.id))).slice(0,3);
  adminReports = picks.map((l,index)=>({
    id:`rep-${l.id}`,
    listingId:l.id,
    reason:[
      state.lang==="fr" ? "Prix ou description à vérifier" : "Price or description needs review",
      state.lang==="fr" ? "Possible annonce déjà vendue" : "May already be sold",
      state.lang==="fr" ? "Photos / catégorie à contrôler" : "Photos / category need checking"
    ][index] || "Review",
    status:"open",
    createdAt:new Date(Date.now() - (index + 1) * 86400000).toISOString()
  }));
  persistState();
}

function canUseSupabaseAdmin(){
  return !!(window.SB && SB.enabled() && state.user?.provider === "supabase" && isAdminUser());
}

function isUuid(value){
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));
}

function reportFromRow(row){
  return {
    id:row.id,
    listingId:row.listing_id,
    reporterId:row.reporter_id,
    reason:row.reason,
    notes:row.notes || "",
    status:row.status || "open",
    createdAt:row.created_at,
    resolvedAt:row.resolved_at || null
  };
}

function profileFromRow(row){
  return normalizeUser({
    id:row.id,
    provider:"supabase",
    email:row.email || "",
    name:row.name || row.business_name || "Supabase user",
    accountType:row.account_type || "personal",
    accountPlan:row.account_plan || "personal-free",
    subscriptionStatus:row.subscription_status || (row.account_type === "business" ? "inactive" : "free"),
    subscriptionCurrentPeriodEnd:row.subscription_current_period_end || null,
    subscriptionProvider:row.subscription_provider || null,
    proTrialStartedAt:row.pro_trial_started_at || null,
    paypalSubscriptionId:row.paypal_subscription_id || null,
    planGrantedUntil:row.plan_granted_until || null,
    businessName:row.business_name || "",
    businessPhone:row.business_phone || row.phone || "",
    role:row.role || "user"
  });
}

async function loadSupabaseAdminData(){
  if(!canUseSupabaseAdmin()) return false;
  const adminOwner = state.user.id;
  const results = await Promise.allSettled([
    SB.fetchReports ? SB.fetchReports() : null,
    SB.fetchBannedUsers ? SB.fetchBannedUsers() : null,
    SB.fetchProfiles ? SB.fetchProfiles() : null,
    SB.fetchAdminSettings ? SB.fetchAdminSettings("category_status") : null,
    SB.fetchModerationRules ? SB.fetchModerationRules() : null,
    SB.fetchAdCampaigns ? SB.fetchAdCampaigns() : null,
    SB.fetchDailyCounts ? SB.fetchDailyCounts(14) : null,
    SB.fetchSiteStats ? SB.fetchSiteStats(14) : null,
    SB.fetchListings ? SB.fetchListings({realOnly:true}) : null
  ]);
  if(state.user?.id !== adminOwner || !canUseSupabaseAdmin()) return false;
  const [reports, banned, profiles, categoryStatus, rules, campaigns, counts, siteStats, listings] = results.map(result=>result.status === "fulfilled" ? result.value : null);
  window.adminDataLoadFailed = results.some((result,index)=>result.status === "rejected" || (![3,4].includes(index) && result.value === null));
  if(Array.isArray(listings)) adminListingRecords = listings;
  if(Array.isArray(reports)) adminReports = reports.map(reportFromRow);
  if(Array.isArray(banned)) adminBanned = banned.map(row=>String(row.user_id));
  if(Array.isArray(profiles)) adminProfiles = profiles.map(profileFromRow);
  if(categoryStatus && typeof categoryStatus === "object") adminCategoryStatus = categoryStatus;
  if(rules) adminModerationRules = { categories:rules.categories || [], keywords:rules.keywords || [] };
  if(Array.isArray(campaigns)) adminAdCampaigns = campaigns;
  if(Array.isArray(counts)) adminDailyCounts = counts;
  if(siteStats) adminSiteStats = {days:siteStats.days || [], errors:siteStats.errors || []};
  buildCats();
  buildFilters();
  return true;
}

async function loadSupabasePublicSettings(){
  if(!(window.SB && SB.enabled() && SB.fetchAdminSettings)) return false;
  const categoryStatus = await SB.fetchAdminSettings("category_status");
  if(categoryStatus && typeof categoryStatus === "object"){
    adminCategoryStatus = categoryStatus;
    buildCats();
    buildFilters();
    render();
    return true;
  }
  return false;
}

function adminPrice(l){
  if(!postFieldProfile(l.cat, l.sub || "").price) return state.lang==="fr" ? "Sans prix" : "No price";
  return listingPriceHTML(l).replace(/<[^>]*>/g," ").trim();
}

function adminListingItems(){ return isAdminUser() && Array.isArray(adminListingRecords) ? adminListingRecords : L; }
function findAdminListing(id){ return adminListingItems().find(l=>String(l.id) === String(id)) || L.find(l=>String(l.id) === String(id)); }
function syncAdminPublicListing(listing){
  const index = L.findIndex(l=>String(l.id) === String(listing.id));
  if(listing.moderationStatus && listing.moderationStatus !== "approved"){
    if(index >= 0) L.splice(index,1);
  }else if(index >= 0) Object.assign(L[index],listing);
  else if(listing.sellerId && !listing.sold && (!listing.status || listing.status === "active")) L.unshift(listing);
}

function adminUsers(){
  if(adminProfiles.length){
    const counts = new Map();
    adminListingItems().forEach(l=>{
      const key = l.ownerId || l.sellerId;
      if(key) counts.set(String(key), (counts.get(String(key)) || 0) + 1);
    });
    return adminProfiles.map(u=>({...u, listings:counts.get(String(u.id)) || 0}));
  }
  const map = new Map();
  Object.values(usersByEmail).forEach(user=>{
    if(!user?.email) return;
    const u = normalizeUser(user);
    map.set(u.id || u.email, {...u, listings:adminListingItems().filter(l=>l.ownerId === u.id || l.sellerId === u.id).length});
  });
  adminListingItems().forEach(l=>{
    const key = l.ownerId || l.sellerId || sellerName(l);
    if(map.has(key)) return;
    map.set(key, {
      id:key,
      name:sellerName(l),
      email:l.sellerId ? "Supabase user" : "Demo seller",
      role:"seller",
      accountType:l.pro ? "business" : "personal",
      listings:adminListingItems().filter(x=>(x.ownerId || x.sellerId || sellerName(x)) === key).length
    });
  });
  return [...map.values()];
}

function adminStats(){
  const boosted = adminListingItems().filter(l=>l.boosted || l.feat);
  const boostRevenue = adminListingItems().reduce((sum,l)=>sum + (l.boost?.paid ? Number(l.boost.eur || 0) : 0), 0);
  const proRevenue = Object.values(usersByEmail).reduce((sum,u)=>sum + (hasActiveProSubscription(normalizeUser(u)) ? 29 : 0), 0);
  return {
    listings:adminListingItems().length,
    active:adminListingItems().filter(l=>!l.sold).length,
    pending:adminListingItems().filter(l=>l.moderationStatus === "pending").length,
    reports:adminReports.filter(r=>r.status !== "resolved").length,
    boosted:boosted.length,
    users:adminUsers().length,
    revenue:boostRevenue + proRevenue
  };
}

async function openAdmin(){
  if(!state.user){
    requireAccount("admin");
    showToast(state.lang==="fr" ? "Connectez-vous avec un compte admin." : "Sign in with an admin account.");
    return;
  }
  if(!isAdminUser()){
    showToast(state.lang==="fr" ? "Accès admin réservé." : "Admin access only.");
    return;
  }
  if(canUseSupabaseAdmin()){
    const adminOwner = state.user.id;
    // phone code first: the database refuses admin actions on a password-only session
    if(!(await SB.ensureAdminMfa(state.lang))){
      showToast((state.lang==="fr" ? "Code de sécurité requis pour l'admin." : "Security code required for admin.") + (SB.lastMfaError ? " (" + SB.lastMfaError + ")" : ""));
      SB.lastMfaError = "";
      return;
    }
    await Promise.all([loadSupabaseAdminData(), window.AdminConsole?.load()]);
    if(state.user?.id !== adminOwner || !isAdminUser()) return;
  }else ensureAdminReports();
  renderAdmin(adminTab);
  openModal("adminModal");
}

function renderAdmin(tab=adminTab){
  if(!isAdminUser()) return;
  if(window.AdminConsole) return AdminConsole.render(tab);
  adminTab = tab;
  const body = document.getElementById("adminBody");
  if(!body) return;
  const stats = adminStats();
  const labels = {
    overview:state.lang==="fr" ? "Vue globale" : "Overview",
    listings:state.lang==="fr" ? "Annonces" : "Listings",
    moderation:state.lang==="fr" ? "À valider" : "To review",
    reports:state.lang==="fr" ? "Signalements" : "Reports",
    users:state.lang==="fr" ? "Utilisateurs" : "Users",
    boosts:state.lang==="fr" ? "Boosts" : "Boosts",
    ads:state.lang==="fr" ? "Publicités" : "Ads",
    categories:state.lang==="fr" ? "Catégories" : "Categories",
    stats:state.lang==="fr" ? "Statistiques" : "Stats"
  };
  body.innerHTML = `
    <div class="admin-shell">
      <div class="admin-note">${state.lang==="fr" ? "Connecté comme admin. Les actions modifient l'app tout de suite; avec Supabase elles utilisent les règles admin ajoutées au schéma." : "Signed in as admin. Actions update the app immediately; with Supabase they use the admin rules added to the schema."}</div>
      <div class="admin-tabs">
        ${Object.entries(labels).map(([key,label])=>`<button type="button" class="admin-tab" aria-pressed="${adminTab===key}" data-click="renderAdmin" data-click-args='${dataArgs([key])}'>${label}${key==="moderation" && stats.pending ? ` (${stats.pending})` : ""}</button>`).join("")}
      </div>
      <div class="admin-metrics">
        <div class="admin-metric"><b>${stats.listings}</b><span>${state.lang==="fr" ? "annonces" : "listings"}</span></div>
        <div class="admin-metric"><b>${stats.active}</b><span>${state.lang==="fr" ? "actives" : "active"}</span></div>
        <div class="admin-metric"><b>${stats.pending}</b><span>${state.lang==="fr" ? "à valider" : "to review"}</span></div>
        <div class="admin-metric"><b>${stats.reports}</b><span>${state.lang==="fr" ? "à vérifier" : "to review"}</span></div>
        <div class="admin-metric"><b>${stats.boosted}</b><span>${state.lang==="fr" ? "boostées" : "boosted"}</span></div>
        <div class="admin-metric"><b>${money(stats.revenue,"eur")}</b><span>${state.lang==="fr" ? "revenu démo" : "demo revenue"}</span></div>
      </div>
      ${adminPanelHTML(adminTab)}
    </div>`;
}

function adminPanelHTML(tab){
  if(tab === "listings") return adminListingsHTML(adminListingItems());
  if(tab === "moderation") return adminModerationHTML();
  if(tab === "reports") return adminReportsHTML();
  if(tab === "users") return adminUsersHTML();
  if(tab === "boosts") return adminBoostsHTML();
  if(tab === "ads") return adminAdsHTML();
  if(tab === "categories") return adminCategoriesHTML();
  if(tab === "stats") return adminStatsHTML();
  const recent = [...adminListingItems()].slice(0,5);
  return `
    <div class="admin-grid">
      <section class="admin-panel"><h3>${state.lang==="fr" ? "Dernières annonces" : "Latest listings"}</h3>${adminListingRows(recent)}</section>
      <section class="admin-panel"><h3>${state.lang==="fr" ? "Signalements ouverts" : "Open reports"}</h3>${adminReportRows(adminReports.filter(r=>r.status !== "resolved").slice(0,5))}</section>
    </div>`;
}

function adminListingRows(items){
  return `<div class="admin-table">${items.map(l=>`
    <div class="admin-row">
      <img src="${esc(cardMediaFor(l).img)}" alt="" loading="lazy">
      <div><b>${esc(titleFor(l))}</b><br><small>${listingLocationHTML(l.area || "SXM")} · ${esc(adminPrice(l))} · ${esc(l.cat)}${l.boosted ? " · Boost" : ""}${l.sold ? " · Sold" : ""}${l.moderationStatus && l.moderationStatus !== "approved" ? " · " + (l.moderationStatus === "pending" ? (state.lang==="fr" ? "À valider" : "Pending") : (state.lang==="fr" ? "Rejetée" : "Rejected")) : ""}</small></div>
      <div class="admin-actions">
        <button type="button" data-click="openListingFromAdmin" data-click-args='${dataArgs([l.id])}'>${state.lang==="fr" ? "Voir" : "View"}</button>
        <button type="button" data-click="adminEditListing" data-click-args='${dataArgs([l.id])}'>${state.lang==="fr" ? "Modifier" : "Edit"}</button>
        <button type="button" class="primary" data-click="toggleFeaturedAdmin" data-click-args='${dataArgs([l.id])}'>${l.feat ? (state.lang==="fr" ? "Retirer une" : "Unfeature") : (state.lang==="fr" ? "Mettre une" : "Feature")}</button>
        <button type="button" data-click="markListingStatusAdmin" data-click-args='${dataArgs([idKey(l.id), l.sold ? "active" : "sold"])}'>${l.sold ? "Active" : "Sold"}</button>
        <button type="button" class="danger" data-click="removeListingAdmin" data-click-args='${dataArgs([l.id])}'>${state.lang==="fr" ? "Supprimer" : "Remove"}</button>
      </div>
    </div>`).join("") || `<p>${state.lang==="fr" ? "Rien à afficher." : "Nothing to show."}</p>`}</div>`;
}

function filterListingsBySearch(items, q){
  const needle = (q || "").trim().toLowerCase();
  if(!needle) return items;
  return items.filter(l=>[titleFor(l), l.cat, l.sub, l.area, l.desc].filter(Boolean).join(" ").toLowerCase().includes(needle));
}

function filterAdminListings(value){
  adminListingSearch = value;
  const el = document.getElementById("adminListingResults");
  if(el) el.innerHTML = adminListingRows(filterListingsBySearch(adminListingItems(), adminListingSearch));
}

function adminListingsHTML(items){
  return `<section class="admin-panel">
    <h3>${state.lang==="fr" ? "Gérer les annonces" : "Manage listings"}</h3>
    <input type="text" class="admin-search" placeholder="${state.lang==="fr" ? "Rechercher par titre, catégorie, zone..." : "Search by title, category, area..."}" value="${esc(adminListingSearch)}" data-input="filterAdminListings" data-input-args='${dataArgs(["__VALUE__"])}'>
    <div id="adminListingResults">${adminListingRows(filterListingsBySearch(items, adminListingSearch))}</div>
  </section>`;
}

function adminEditListing(id){
  closeModal("adminModal");
  openEditListing(id);
}

function adminReportRows(items){
  return `<div class="admin-table">${items.map(r=>{
    const l = adminListingItems().find(x=>String(x.id) === String(r.listingId));
    return `<div class="admin-row ${l ? "" : "no-img"}">
      ${l ? `<img src="${esc(cardMediaFor(l).img)}" alt="" loading="lazy">` : ""}
      <div><b>${esc(l ? titleFor(l) : "Listing removed")}</b><br><small>${esc(r.reason)} · ${r.createdAt ? new Date(r.createdAt).toLocaleDateString(state.lang==="fr"?"fr-FR":"en-US") : ""} · ${esc(r.status)}</small>${r.notes ? `<br><small>${esc(r.notes)}</small>` : ""}</div>
      <div class="admin-actions">
        ${l ? `<button type="button" data-click="openListingFromAdmin" data-click-args='${dataArgs([l.id])}'>${state.lang==="fr" ? "Voir" : "View"}</button><button type="button" class="danger" data-click="removeListingAdmin" data-click-args='${dataArgs([l.id])}'>${state.lang==="fr" ? "Supprimer" : "Remove"}</button>` : ""}
        <button type="button" class="primary" data-click="resolveReportAdmin" data-click-args='${dataArgs([r.id])}'>${state.lang==="fr" ? "Résoudre" : "Resolve"}</button>
      </div>
    </div>`;
  }).join("") || `<p>${state.lang==="fr" ? "Aucun signalement ouvert." : "No open reports."}</p>`}</div>`;
}

function adminReportsHTML(){
  return `<section class="admin-panel"><h3>${state.lang==="fr" ? "Signalements" : "Reports"}</h3>${adminReportRows(adminReports)}</section>`;
}

function adminModerationHTML(){
  const pending = adminListingItems().filter(l=>l.moderationStatus === "pending");
  setTimeout(()=>fillAdminAiChecks(pending.map(l=>l.id)), 0); // the panel HTML is in the page by then
  const catOptions = CATS.filter(c=>c.id!=="all");
  return `<section class="admin-panel">
    <h3>${state.lang==="fr" ? "Annonces à valider" : "Listings to review"}</h3>
    <p class="admin-note">${state.lang==="fr"
      ? "Les comptes Pro publient toujours directement. Une annonce personnelle attend votre validation seulement si sa catégorie ou un mot-clé ci-dessous la signale."
      : "Pro accounts always publish instantly. A personal listing waits for your approval only if its category or a keyword below flags it."}</p>
    <div class="admin-table">
      ${pending.map(l=>`
        <div class="admin-row">
          <img src="${esc(cardMediaFor(l).img)}" alt="" loading="lazy">
          <div>
            <b>${esc(titleFor(l))}</b><br>
            <small>${listingLocationHTML(l.area || "SXM")} · ${esc(adminPrice(l))} · ${esc(l.cat)} · ${esc(sellerName(l))}</small>
            <div class="ai-scan-result" id="aiScan-${l.id}"></div>
          </div>
          <div class="admin-actions">
            <button type="button" data-click="openListingFromAdmin" data-click-args='${dataArgs([l.id])}'>${state.lang==="fr" ? "Voir" : "View"}</button>
            <button type="button" class="primary" data-click="setModerationStatusAdmin" data-click-args='${dataArgs([l.id, 'approved'])}'>${state.lang==="fr" ? "Approuver" : "Approve"}</button>
            <button type="button" class="danger" data-click="setModerationStatusAdmin" data-click-args='${dataArgs([l.id, 'rejected'])}'>${state.lang==="fr" ? "Rejeter" : "Reject"}</button>
          </div>
        </div>`).join("") || `<p>${state.lang==="fr" ? "Rien à valider." : "Nothing to review."}</p>`}
    </div>
    <div class="admin-panel" style="margin-top:16px">
      <h3>${state.lang==="fr" ? "Règles de filtrage" : "Filtering rules"}</h3>
      <p class="admin-note">${state.lang==="fr"
        ? "Cochez les catégories à toujours faire valider, et/ou listez des mots interdits (séparés par des virgules)."
        : "Check categories that always need review, and/or list banned words (comma-separated)."}</p>
      <div class="admin-cat-checks" id="adminModCats">
        ${catOptions.map(c=>`<label><input type="checkbox" value="${c.id}" ${adminModerationRules.categories.includes(c.id) ? "checked" : ""}> ${c[state.lang]}</label>`).join("")}
      </div>
      <textarea id="adminModKeywords" rows="3" placeholder="${state.lang==="fr" ? "ex: arme, pistolet, drogue" : "e.g. weapon, gun, drug"}">${esc((adminModerationRules.keywords || []).join(", "))}</textarea>
      <div class="detail-actions"><button type="button" class="primary-btn" data-click="saveModerationRulesAdmin">${state.lang==="fr" ? "Enregistrer les règles" : "Save rules"}</button></div>
    </div>
  </section>`;
}

async function setModerationStatusAdmin(id, status){
  const l = adminListingItems().find(x=>String(x.id) === String(id));
  if(!l) return;
  const ok = await confirmedAdminWrite(()=>SB.setListingModerationStatus(id, status));
  if(!ok){ showToast(state.lang==="fr" ? "Échec" : "Failed"); return; }
  l.moderationStatus = status;
  syncAdminPublicListing(l);
  refreshAdmin();
  showToast(status === "approved"
    ? (state.lang==="fr" ? "Annonce approuvée" : "Listing approved")
    : (state.lang==="fr" ? "Annonce rejetée" : "Listing rejected"));
}

async function saveModerationRulesAdmin(){
  const boxes = [...document.querySelectorAll("#adminModCats input[type=checkbox]:checked")].map(b=>b.value);
  const kws = (document.getElementById("adminModKeywords")?.value || "").split(/[,\n]/).map(s=>s.trim()).filter(Boolean);
  const ok = await confirmedAdminWrite(()=>SB.saveModerationRules(boxes, kws));
  if(ok){
    adminModerationRules = { categories:boxes, keywords:kws };
    showToast(state.lang==="fr" ? "Règles enregistrées" : "Rules saved");
  } else showToast(state.lang==="fr" ? "Échec de l'enregistrement" : "Save failed");
}

// Why the automatic AI check (moderate-listing) hid a listing, under each one in the review queue.
async function fillAdminAiChecks(ids){
  if(!ids.length || !window.SB?.fetchAiChecks) return;
  const checks = await SB.fetchAiChecks(ids);
  (checks || []).forEach(c=>{
    const box = document.getElementById("aiScan-" + c.listing_id);
    if(!box || !c.checked_at) return;
    box.textContent = c.flagged
      ? (state.lang==="fr" ? "⚠ IA : " : "⚠ AI: ") + (c.reason || "")
      : (state.lang==="fr" ? "✓ L'IA n'a rien vu de suspect." : "✓ The AI saw nothing suspicious.");
  });
}

async function scanListingPhotosAdmin(id, btn){
  const l = adminListingItems().find(x=>String(x.id) === String(id));
  const box = document.getElementById("aiScan-" + id);
  if(!l || !l.photos || !l.photos.length){ if(box) box.textContent = state.lang==="fr" ? "Aucune photo." : "No photo."; return; }
  if(!canUseSupabaseAdmin()){ if(box) box.textContent = state.lang==="fr" ? "Nécessite Supabase." : "Requires Supabase."; return; }
  if(btn) btn.disabled = true;
  if(box) box.textContent = state.lang==="fr" ? "Analyse en cours..." : "Scanning...";
  const results = [];
  for(const url of l.photos.slice(0,PRO_PHOTO_LIMIT)) results.push(await SB.moderatePhoto(url));
  if(btn) btn.disabled = false;
  const errored = results.find(r=>r && r.error);
  const flagged = results.some(r=>r && r.flagged);
  const labelNames = [...new Set(results.flatMap(r=>(r && r.labels) || []).map(x=>x.name).filter(Boolean))];
  if(box){
    if(errored) box.textContent = (state.lang==="fr" ? "Erreur: " : "Error: ") + errored.error;
    else box.textContent = flagged
      ? (state.lang==="fr" ? "⚠ Signalé par l'IA : " : "⚠ Flagged by AI: ") + labelNames.join(", ")
      : (state.lang==="fr" ? "✓ Rien de suspect détecté." : "✓ Nothing suspicious detected.");
  }
}

// A plan is still the one an admin granted while its end date equals the
// grant marker; a paid subscription that starts later moves the end date.
function isGrantedPlan(u){
  return !!(u?.planGrantedUntil && hasActiveProSubscription(u) &&
    new Date(u.planGrantedUntil).getTime() === new Date(u.subscriptionCurrentPeriodEnd).getTime());
}
function adminPlanLabel(u){
  if(!hasActiveProSubscription(u)) return "";
  const plan = accountPlan(u.accountPlan)[state.lang];
  if(!isGrantedPlan(u)) return ` · ${plan}`;
  const until = new Date(u.planGrantedUntil).toLocaleDateString(state.lang==="fr" ? "fr-FR" : "en-US");
  return ` · ${plan} ${state.lang==="fr" ? "offert jusqu'au" : "granted until"} ${until}`;
}
function adminGrantFormHTML(u){
  const plans = Object.keys(ACCOUNT_PLANS).filter(isPaidPlan);
  const months = [1, 3, 6, 12];
  return `<div class="admin-grant">
    <select id="grantPlanSelect" aria-label="${state.lang==="fr" ? "Plan à offrir" : "Plan to grant"}">${plans.map(p=>`<option value="${esc(p)}" ${p === "pro-business" ? "selected" : ""}>${esc(accountPlan(p)[state.lang])} · ${listingLimitLabel(p)}</option>`).join("")}</select>
    <select id="grantMonthsSelect" aria-label="${state.lang==="fr" ? "Durée" : "Duration"}">${months.map(m=>`<option value="${m}" ${m === 3 ? "selected" : ""}>${m} ${state.lang==="fr" ? "mois" : (m === 1 ? "month" : "months")}</option>`).join("")}</select>
    <button type="button" class="primary" data-click="confirmGrantPlanAdmin" data-click-args='${dataArgs([String(u.id)])}'>${state.lang==="fr" ? "Confirmer" : "Confirm"}</button>
    <button type="button" data-click="openGrantPlanAdmin" data-click-args='${dataArgs([String(u.id)])}'>${state.lang==="fr" ? "Annuler" : "Cancel"}</button>
  </div>`;
}
function listingLimitLabel(plan){
  const limit = accountPlan(plan).limit;
  if(limit === Infinity) return state.lang==="fr" ? "annonces illimitées" : "unlimited listings";
  return `${limit} ${state.lang==="fr" ? "annonces" : "listings"}`;
}
function adminGrantButtonHTML(u){
  if(!canUseSupabaseAdmin() || !isUuid(u.id)) return "";
  if(isGrantedPlan(u)){
    return `<button type="button" class="danger" data-click="revokeGrantedPlanAdmin" data-click-args='${dataArgs([String(u.id)])}'>${state.lang==="fr" ? "Retirer le plan offert" : "Remove granted plan"}</button>`;
  }
  // Someone paying for a plan is left alone.
  if(hasActiveProSubscription(u)) return "";
  return `<button type="button" class="primary" data-click="openGrantPlanAdmin" data-click-args='${dataArgs([String(u.id)])}'>${state.lang==="fr" ? "Offrir un plan Pro" : "Grant a Pro plan"}</button>`;
}

function adminUserRows(list){
  return list.map(u=>{
    const banned = adminBanned.includes(String(u.id));
    const canManage = !canUseSupabaseAdmin() || isUuid(u.id);
    return `<div class="admin-row no-img">
      <div><b>${esc(u.businessName || u.name || u.email)}</b><br><small>${esc(u.email || "")} · ${esc(u.accountType || "personal")}${esc(adminPlanLabel(u))} · ${u.listings || 0} listings · ${banned ? "Banned" : "Active"}${u.role === "admin" ? " · Admin" : ""}</small></div>
      <div class="admin-actions">
        <button type="button" class="primary" data-click="openSellerTrust" data-click-args='${dataArgs([String(u.id), u.businessName || u.name || u.email])}' ${canUseSupabaseAdmin() && isUuid(u.id) ? "" : "disabled"}>${state.lang==="fr" ? "Étoiles / Confiance" : "Stars / Trusted"}</button>
        ${adminGrantButtonHTML(u)}
        <button type="button" data-click="toggleAdminRole" data-click-args='${dataArgs([String(u.id)])}' ${canManage ? "" : "disabled"}>${u.role === "admin" ? (state.lang==="fr" ? "Retirer les droits admin" : "Remove admin role") : (state.lang==="fr" ? "Donner les droits admin" : "Grant admin role")}</button>
        <button type="button" class="danger" data-click="toggleBanUser" data-click-args='${dataArgs([String(u.id)])}' ${canManage ? "" : "disabled"}>${banned ? (state.lang==="fr" ? "Débloquer" : "Unban") : (state.lang==="fr" ? "Bannir" : "Ban")}</button>
        <button type="button" class="danger" data-click="deleteUserAdmin" data-click-args='${dataArgs([String(u.id)])}' ${canUseSupabaseAdmin() && isUuid(u.id) ? "" : "disabled"}>${state.lang==="fr" ? "Supprimer le compte" : "Delete account"}</button>
      </div>
      ${adminGrantFor === String(u.id) && !hasActiveProSubscription(u) ? adminGrantFormHTML(u) : ""}
    </div>`;
  }).join("") || `<p>${state.lang==="fr" ? "Aucun utilisateur." : "No users."}</p>`;
}

function filterUsersBySearch(list, q){
  const needle = (q || "").trim().toLowerCase();
  if(!needle) return list;
  return list.filter(u=>[u.name, u.businessName, u.email].filter(Boolean).join(" ").toLowerCase().includes(needle));
}

function filterAdminUsers(value){
  adminUserSearch = value;
  const el = document.getElementById("adminUserResults");
  if(el) el.innerHTML = adminUserRows(filterUsersBySearch(adminUsers(), adminUserSearch));
}

function adminUsersHTML(){
  return `<section class="admin-panel">
    <h3>${state.lang==="fr" ? "Utilisateurs et bannissements" : "Users and bans"}</h3>
    <input type="text" class="admin-search" placeholder="${state.lang==="fr" ? "Rechercher par nom ou email..." : "Search by name or email..."}" value="${esc(adminUserSearch)}" data-input="filterAdminUsers" data-input-args='${dataArgs(["__VALUE__"])}'>
    <div id="adminUserResults" class="admin-table">${adminUserRows(filterUsersBySearch(adminUsers(), adminUserSearch))}</div>
  </section>`;
}

async function deleteUserAdmin(id){
  if(!canUseSupabaseAdmin() || !isUuid(id)) return;
  if(state.user && state.user.id === id){
    showToast(state.lang==="fr" ? "Vous ne pouvez pas supprimer votre propre compte ici." : "You can't delete your own account here.");
    return;
  }
  if(!confirm(state.lang==="fr" ? "Supprimer définitivement ce compte ? Cette action est irréversible." : "Permanently delete this account? This cannot be undone.")) return;
  const res = await SB.adminDeleteUser(id);
  if(res && res.ok){
    adminProfiles = adminProfiles.filter(u=>String(u.id) !== String(id));
    showToast(state.lang==="fr" ? "Compte supprimé" : "Account deleted");
    refreshAdmin();
  } else {
    showToast((state.lang==="fr" ? "Échec : " : "Failed: ") + (res && res.error ? res.error : "?"));
  }
}

function adminBoostsHTML(){
  const boosted = adminListingItems().filter(l=>l.boosted || l.feat);
  return `<section class="admin-panel"><h3>${state.lang==="fr" ? "Boosts et visibilité payante" : "Boosts and paid visibility"}</h3>${adminListingRows(boosted)}
    <div class="detail-actions"><button type="button" class="primary-btn" data-click="renderAdmin" data-click-args='${dataArgs(['listings'])}'>${state.lang==="fr" ? "Choisir une annonce à booster" : "Choose a listing to boost"}</button></div>
  </section>`;
}

const ADMIN_AD_PLACEMENTS = ["desktop-leaderboard","content-1","content-2","content-3","home-top","feed","listing-detail","inbox","sticky-bottom"];

function adminAdRowHTML(c){
  const id = c.id;
  const isNew = !adminAdCampaigns.some(x=>x.id === id && x._saved);
  return `<div class="admin-ad-row" id="adRow-${esc(id)}">
    <div class="admin-ad-grid">
      <label>ID<input type="text" class="ad-id" value="${esc(id)}" ${isNew ? "" : "readonly"}></label>
      <label>${state.lang==="fr" ? "Actif" : "Active"}<select class="ad-active"><option value="true" ${c.active !== false ? "selected" : ""}>${state.lang==="fr" ? "Oui" : "Yes"}</option><option value="false" ${c.active === false ? "selected" : ""}>${state.lang==="fr" ? "Non" : "No"}</option></select></label>
      <label>${state.lang==="fr" ? "Annonceur" : "Sponsor"}<input type="text" class="ad-sponsor" value="${esc(c.sponsor || "")}"></label>
      <label>URL<input type="text" class="ad-url" value="${esc(c.url || "")}" placeholder="https://..."></label>
      <label>${state.lang==="fr" ? "Site internet (facultatif)" : "Website (optional)"}<input type="text" inputmode="url" class="ad-website-url" maxlength="300" value="${esc(c.website || "")}" placeholder="my-business.com"></label>
      <label>${state.lang==="fr" ? "Image (optionnel)" : "Image (optional)"}<input type="text" class="ad-image" value="${esc(c.image || "")}" placeholder="https://..."></label>
      <label>${state.lang==="fr" ? "Poids" : "Weight"}<input type="number" class="ad-weight" min="0" value="${c.weight == null ? 1 : c.weight}"></label>
      <label>${state.lang==="fr" ? "Début" : "Start"}<input type="date" class="ad-start" value="${esc(c.start_date || "")}"></label>
      <label>${state.lang==="fr" ? "Fin" : "End"}<input type="date" class="ad-end" value="${esc(c.end_date || "")}"></label>
    </div>
    <div class="admin-ad-grid">
      <label>${state.lang==="fr" ? "Titre FR" : "Headline FR"}<input type="text" class="ad-headline-fr" value="${esc(c.headline_fr || "")}"></label>
      <label>${state.lang==="fr" ? "Titre EN" : "Headline EN"}<input type="text" class="ad-headline-en" value="${esc(c.headline_en || "")}"></label>
      <label>${state.lang==="fr" ? "Texte FR" : "Text FR"}<input type="text" class="ad-text-fr" value="${esc(c.text_fr || "")}"></label>
      <label>${state.lang==="fr" ? "Texte EN" : "Text EN"}<input type="text" class="ad-text-en" value="${esc(c.text_en || "")}"></label>
      <label>CTA FR<input type="text" class="ad-cta-fr" value="${esc(c.cta_fr || "")}"></label>
      <label>CTA EN<input type="text" class="ad-cta-en" value="${esc(c.cta_en || "")}"></label>
    </div>
    <div class="admin-cat-checks">
      ${ADMIN_AD_PLACEMENTS.map(p=>`<label><input type="checkbox" class="ad-placement" value="${p}" ${(c.placements || []).includes(p) ? "checked" : ""}> ${p}</label>`).join("")}
    </div>
    <div class="admin-actions">
      <button type="button" class="primary" data-click="saveAdCampaignRow" data-click-args='${dataArgs([id])}'>${state.lang==="fr" ? "Enregistrer" : "Save"}</button>
      <button type="button" class="danger" data-click="deleteAdCampaignRow" data-click-args='${dataArgs([id])}'>${state.lang==="fr" ? "Supprimer" : "Delete"}</button>
    </div>
  </div>`;
}

function adminAdRows(rows){
  return rows.length ? rows.map(c=>adminAdRowHTML(c)).join("") : `<p>${state.lang==="fr" ? "Aucune pub pour l'instant." : "No ads yet."}</p>`;
}

function adminAdsHTML(){
  return `<section class="admin-panel">
    <h3>${state.lang==="fr" ? "Publicités vendues directement" : "Direct-sold ads"}</h3>
    <p class="admin-note">${state.lang==="fr" ? "Une pub active pour un emplacement passe toujours avant AdSense et les messages internes." : "An active ad for a placement always beats AdSense and house promos."}</p>
    <div id="adminAdsList">${adminAdRows(adminAdCampaigns)}</div>
    <div class="detail-actions"><button type="button" class="primary-btn" data-click="addAdCampaignRow">${state.lang==="fr" ? "+ Ajouter une pub" : "+ Add an ad"}</button></div>
  </section>`;
}

function addAdCampaignRow(){
  const id = "ad-" + Date.now().toString(36);
  adminAdCampaigns.unshift({ id, active:true, placements:[], weight:1 });
  const el = document.getElementById("adminAdsList");
  if(el) el.innerHTML = adminAdRows(adminAdCampaigns);
}

async function saveAdCampaignRow(id){
  const row = document.getElementById("adRow-" + id);
  if(!row) return;
  const val = sel => row.querySelector(sel)?.value || "";
  const placements = [...row.querySelectorAll(".ad-placement:checked")].map(x=>x.value);
  const newId = val(".ad-id").trim() || id;
  const payload = {
    id:newId,
    active:val(".ad-active") === "true",
    placements,
    weight:Number(val(".ad-weight")) || 0,
    start_date:val(".ad-start") || null,
    end_date:val(".ad-end") || null,
    sponsor:val(".ad-sponsor"),
    url:val(".ad-url"),
    website:websiteUrl(val(".ad-website-url")) || null,
    image:val(".ad-image") || null,
    headline_fr:val(".ad-headline-fr"), headline_en:val(".ad-headline-en"),
    text_fr:val(".ad-text-fr"), text_en:val(".ad-text-en"),
    cta_fr:val(".ad-cta-fr"), cta_en:val(".ad-cta-en")
  };
  if(!payload.url){ showToast(state.lang==="fr" ? "URL requise" : "URL required"); return; }
  if(val(".ad-website-url").trim() && !payload.website){ showToast(state.lang==="fr" ? "Vérifiez l'adresse du site internet" : "Check the website address"); return; }
  const ok = await confirmedAdminWrite(()=>SB.upsertAdCampaign(payload));
  if(ok){
    payload._saved = true;
    const i = adminAdCampaigns.findIndex(x=>x.id === id);
    if(i >= 0) adminAdCampaigns[i] = payload; else adminAdCampaigns.unshift(payload);
    showToast(state.lang==="fr" ? "Pub enregistrée" : "Ad saved");
    renderAdmin("ads");
  } else showToast(state.lang==="fr" ? "Échec de l'enregistrement" : "Save failed");
}

async function deleteAdCampaignRow(id){
  if(!confirm(state.lang==="fr" ? "Supprimer cette pub ?" : "Delete this ad?")) return;
  const ok = await confirmedAdminWrite(()=>SB.deleteAdCampaign(id));
  if(ok){
    adminAdCampaigns = adminAdCampaigns.filter(x=>x.id !== id);
    renderAdmin("ads");
  } else showToast(state.lang==="fr" ? "Échec de la suppression" : "Delete failed");
}

function adminCategoriesHTML(){
  return `<section class="admin-panel"><h3>${state.lang==="fr" ? "Catégories" : "Categories"}</h3><div class="admin-table">
    ${CATS.filter(c=>c.id!=="all").map(c=>{
      const hidden = !!adminCategoryStatus[c.id]?.hidden;
      const count = adminListingItems().filter(l=>l.cat===c.id).length;
      return `<div class="admin-row">
        <img src="${G[c.id].img}" alt="">
        <div><b>${c[state.lang]}</b><br><small>${count} listings · ${hidden ? "Hidden" : "Visible"}</small></div>
        <div class="admin-actions"><button type="button" class="${hidden ? "primary" : ""}" data-click="toggleCategoryAdmin" data-click-args='${dataArgs([c.id])}'>${hidden ? (state.lang==="fr" ? "Afficher" : "Show") : (state.lang==="fr" ? "Masquer" : "Hide")}</button></div>
      </div>`;
    }).join("")}
  </div></section>`;
}

function adminStatsHTML(){
  const rows = adminDailyCounts;
  const sum = key => rows.reduce((s,r)=>s + (Number(r[key]) || 0), 0);
  const traffic = new Map(adminSiteStats.days.map(d=>[String(d.day), d]));
  const trafficSum = key => adminSiteStats.days.reduce((s,d)=>s + (Number(d[key]) || 0), 0);
  const dayKey = day => String(day).slice(0, 10);
  return `<section class="admin-panel">
    <h3>${state.lang==="fr" ? "Statistiques (14 derniers jours)" : "Stats (last 14 days)"}</h3>
    <div class="admin-metrics">
      <div class="admin-metric"><b>${trafficSum("visits")}</b><span>${state.lang==="fr" ? "visites" : "visits"}</span></div>
      <div class="admin-metric"><b>${trafficSum("views")}</b><span>${state.lang==="fr" ? "pages vues" : "page views"}</span></div>
      <div class="admin-metric"><b>${sum("new_listings")}</b><span>${state.lang==="fr" ? "nouvelles annonces" : "new listings"}</span></div>
      <div class="admin-metric"><b>${sum("new_users")}</b><span>${state.lang==="fr" ? "nouveaux comptes" : "new accounts"}</span></div>
      <div class="admin-metric"><b>${sum("new_messages")}</b><span>${state.lang==="fr" ? "messages" : "messages"}</span></div>
    </div>
    <div class="admin-table">
      ${rows.map(r=>`<div class="admin-row no-img">
        <div><b>${new Date(r.day).toLocaleDateString(state.lang==="fr" ? "fr-FR" : "en-US", {weekday:"short",day:"numeric",month:"short"})}</b></div>
        <div class="admin-actions"><span>${traffic.get(dayKey(r.day))?.visits || 0} ${state.lang==="fr" ? "visites" : "visits"}</span><span>${r.new_listings || 0} ${state.lang==="fr" ? "annonces" : "listings"}</span><span>${r.new_users || 0} ${state.lang==="fr" ? "comptes" : "users"}</span><span>${r.new_messages || 0} ${state.lang==="fr" ? "messages" : "messages"}</span></div>
      </div>`).join("") || `<p>${state.lang==="fr" ? "Pas encore de données." : "No data yet."}</p>`}
    </div>
  </section>
  <section class="admin-panel">
    <h3>${state.lang==="fr" ? "Erreurs rencontrées par les visiteurs (14 derniers jours)" : "Errors hit by visitors (last 14 days)"}</h3>
    <div class="admin-table">
      ${adminSiteStats.errors.map(e=>`<div class="admin-row no-img">
        <div><b>${esc(e.message)}</b><br><small>${esc(String(e.source || "").split("/").pop() || "?")}${e.line ? ":" + Number(e.line) : ""} · ${esc(e.page || "")} · ${esc(e.surface || "")}</small></div>
        <div class="admin-actions"><span>× ${Number(e.count) || 1}</span><span>${new Date(e.last_seen).toLocaleDateString(state.lang==="fr" ? "fr-FR" : "en-US", {day:"numeric",month:"short"})}</span></div>
      </div>`).join("") || `<p>${state.lang==="fr" ? "Aucune erreur signalée." : "No errors reported."}</p>`}
    </div>
  </section>`;
}

async function syncAdminListing(l, removed=false){
  return confirmedAdminWrite(()=>removed ? SB.deleteListing(l.id) : SB.updateListing(l), l);
}

async function confirmedAdminWrite(write, localValue=true){
  if(state.user?.provider !== "supabase"){
    if(isLocalDevHost() && isAdminUser()) return localValue;
    return null;
  }
  try{
    if(!canUseSupabaseAdmin()) throw new Error("Admin service unavailable");
    const saved = await write();
    if(!saved) throw new Error("Admin change was not saved");
    return saved;
  }catch(e){
    showToast(state.lang==="fr" ? "Modification non confirmée. Actualisez puis réessayez." : "Change not confirmed. Refresh and try again.");
    return null;
  }
}

function refreshAdmin(){
  window.AdminConsole?.load().then(()=>{ if(isAdminUser() && document.getElementById("adminModal").classList.contains("open")) renderAdmin(adminTab); });
  persistState();
  render();
  renderAdmin(adminTab);
}

async function toggleFeaturedAdmin(id){
  const l = adminListingItems().find(x=>String(x.id) === String(id));
  if(!l) return;
  const candidate = {...l, feat:!l.feat};
  if(candidate.feat && !candidate.boosted) candidate.boosted = true;
  const saved = await syncAdminListing(candidate);
  if(!saved) return;
  Object.assign(l, typeof saved === "object" ? saved : candidate);
  syncAdminPublicListing(l);
  refreshAdmin();
}

async function markListingStatusAdmin(id, status){
  const l = adminListingItems().find(x=>String(x.id) === String(id));
  if(!l) return;
  const candidate = {...l, status, sold:status === "sold", reserved:status === "reserved"};
  const saved = await confirmedAdminWrite(()=>SB.adminSetListingStatus(id, status), candidate);
  if(!saved) return;
  Object.assign(l, typeof saved === "object" ? saved : candidate);
  syncAdminPublicListing(l);
  refreshAdmin();
}

async function removeListingAdmin(id){
  const index = adminListingItems().findIndex(x=>String(x.id) === String(id));
  if(index < 0) return;
  const removed = adminListingItems()[index];
  if(!(await syncAdminListing(removed, true))) return;
  const currentIndex = L.findIndex(x=>String(x.id) === String(id));
  if(currentIndex >= 0) L.splice(currentIndex, 1);
  if(adminListingRecords) adminListingRecords = adminListingRecords.filter(x=>String(x.id) !== String(id));
  userListings = userListings.filter(x=>String(x.id) !== String(id));
  adminReports = adminReports.map(r=>String(r.listingId) === String(id) ? {...r,status:"resolved"} : r);
  refreshAdmin();
}

async function resolveReportAdmin(id){
  const row = await confirmedAdminWrite(()=>SB.resolveReport(id));
  if(!row) return;
  if(state.user?.provider === "supabase"){
    adminReports = adminReports.map(r=>String(r.id) === String(id) ? reportFromRow(row) : r);
  }else{
    adminReports = adminReports.map(r=>r.id === id ? {...r,status:"resolved",resolvedAt:new Date().toISOString()} : r);
  }
  refreshAdmin();
}

async function toggleBanUser(id){
  const key = String(id);
  if(state.user?.provider === "supabase"){
    if(!isUuid(key)){
      showToast(state.lang==="fr" ? "Utilisateur Supabase requis." : "Supabase user required.");
      return;
    }
    if(adminBanned.includes(key)){
      const ok = await confirmedAdminWrite(()=>SB.unbanUser(key));
      if(ok) adminBanned = adminBanned.filter(x=>x!==key);
    } else {
      const row = await confirmedAdminWrite(()=>SB.banUser(key));
      if(row) adminBanned = [...adminBanned, key];
    }
  } else {
    adminBanned = adminBanned.includes(key) ? adminBanned.filter(x=>x!==key) : [...adminBanned, key];
  }
  refreshAdmin();
}

let adminGrantFor = null;
function openGrantPlanAdmin(id){
  adminGrantFor = adminGrantFor === String(id) ? null : String(id);
  filterAdminUsers(adminUserSearch);
}

function applyAdminProfileRow(row){
  adminProfiles = adminProfiles.map(u=>String(u.id) === String(row.id) ? profileFromRow(row) : u);
}

async function confirmGrantPlanAdmin(id){
  const key = String(id);
  if(!canUseSupabaseAdmin() || !isUuid(key)) return;
  const plan = document.getElementById("grantPlanSelect")?.value;
  const months = Number(document.getElementById("grantMonthsSelect")?.value);
  const row = await confirmedAdminWrite(()=>SB.grantPlan(key, plan, months));
  if(!row) return;
  adminGrantFor = null;
  applyAdminProfileRow(row);
  showToast(state.lang==="fr" ? "Plan Pro offert." : "Pro plan granted.");
  refreshAdmin();
}

async function revokeGrantedPlanAdmin(id){
  const key = String(id);
  if(!canUseSupabaseAdmin() || !isUuid(key)) return;
  if(!confirm(state.lang==="fr" ? "Retirer le plan offert à ce compte ? Il repasse en compte gratuit tout de suite." : "Remove the granted plan from this account? It goes back to a free account right away.")) return;
  const row = await confirmedAdminWrite(()=>SB.revokeGrantedPlan(key));
  if(!row) return;
  applyAdminProfileRow(row);
  showToast(state.lang==="fr" ? "Plan offert retiré." : "Granted plan removed.");
  refreshAdmin();
}

async function toggleAdminRole(id){
  const key = String(id);
  if(state.user?.provider === "supabase"){
    if(!isUuid(key)){
      showToast(state.lang==="fr" ? "Utilisateur Supabase requis." : "Supabase user required.");
      return;
    }
    const user = adminProfiles.find(u=>String(u.id) === key);
    const nextRole = user?.role === "admin" ? "user" : "admin";
    const row = await confirmedAdminWrite(()=>SB.updateUserRole(key, nextRole));
    if(row){
      adminProfiles = adminProfiles.map(u=>String(u.id) === key ? profileFromRow(row) : u);
      if(String(state.user?.id) === key) state.user.role = row.role || nextRole;
    }
  } else {
    const user = Object.values(usersByEmail).find(u=>String(u.id) === key);
    if(user){
      user.role = user.role === "admin" ? "user" : "admin";
      usersByEmail[(user.email || "").toLowerCase()] = user;
    }
  }
  refreshAdmin();
}

async function toggleCategoryAdmin(id){
  const candidate = {...adminCategoryStatus, [id]:{hidden:!adminCategoryStatus[id]?.hidden}};
  if(!(await confirmedAdminWrite(()=>SB.saveAdminSettings("category_status", candidate)))) return;
  adminCategoryStatus = candidate;
  if(state.cat === id && adminCategoryStatus[id].hidden) state.cat = "all";
  buildCats();
  buildFilters();
  refreshAdmin();
}

function openPostModal(){
  if(window.SiteConsole?.paused() && !isAdminUser()){
    showToast(state.lang === "fr" ? "Les nouvelles annonces sont temporairement suspendues." : "New listings are temporarily paused.");
    return;
  }
  if(!state.user){
    requireAccount("post");
    return;
  }
  if(state.user.accountType === "business" && !hasActiveProSubscription(state.user)){
    showToast(t().proPostBlocked);
    openPaymentModal({existingUser:true, plan:state.user.accountPlan, after:"post"});
    return;
  }
  const limit = listingLimitFor(state.user);
  if(Number.isFinite(limit) && publicationUsageCountFor(state.user) >= limit){
    showToast(publicationLimitMessage(limit));
    if(state.user.accountType === "business") openPricingInfo();
    return;
  }
  editingListingId = null;
  // Subscribed businesses post from the Studio Pro (pro-studio.js), on the site and in both apps.
  if(window.studioCanUse?.()){ openProStudio(); return; }
  if(window.SXM?.openWorkflow?.("post")) return;
  buildPostForm();
  const wantedBox = document.getElementById("postKindWanted");
  if(wantedBox) wantedBox.checked = false; // a new ad is a normal offer
  openModal("postModal");
  maybeOfferDraftRestore();
}

function setPostModalMode(isEditing){
  const title = document.getElementById("postTitle");
  const submit = document.getElementById("postSubmitBtn");
  if(title){
    title.textContent = isEditing
      ? (state.lang==="fr" ? "Modifier l'annonce" : "Edit listing")
      : (state.lang==="fr" ? "Publier une annonce" : "Post an ad");
  }
  if(submit){
    submit.textContent = isEditing
      ? (state.lang==="fr" ? "Enregistrer les modifications" : "Save changes")
      : t().postSubmit;
  }
}

function openEditListing(id, e){
  if(e) e.stopPropagation();
  const listing = isAdminUser() ? findAdminListing(id) : L.find(item=>idKey(item.id)===idKey(id));
  if(!listing || (!isOwnListing(listing) && !isAdminUser())){
    showToast(state.lang==="fr" ? "Vous ne pouvez modifier que vos propres annonces." : "You can only edit your own listings.");
    return;
  }
  if(window.openStudioEdit?.(listing)) return;
  editingListingId = listing.id;
  closeModal("detailModal");
  buildPostForm(listing);
  openModal("postModal");
}

/* ---- Cycle de vie d'une annonce, côté vendeur (pas admin) ---- */
function listingIsSold(l){
  return !!(l && (l.sold || l.status === "sold"));
}

function listingIsExpired(l){
  return !!(l && l.status === "expired");
}

function syncOwnListingPatch(id, patch){
  const l = L.find(x=>idKey(x.id)===idKey(id));
  if(l) Object.assign(l, patch);
  const u = userListings.find(x=>idKey(x.id)===idKey(id));
  if(u) Object.assign(u, patch);
  removeListingExpiryNotifications(id);
  return l;
}

// A failed write must leave the listing, reminders, and favorites intact.
// SB methods return null/false for rejected writes as well as throwing on
// network failures. Apply local changes only after backend confirmation.
const pendingOwnListingChanges = new Set();
async function saveOwnListingChange(listing, patch, {renew=false, remove=false} = {}){
  if(!state.user) return null;
  if(state.user.provider !== "supabase") return remove ? true : patch;
  const userId = state.user.id;
  const revision = authProjectionRevision;
  const key = JSON.stringify([revision, userId, idKey(listing.id)]);
  if(pendingOwnListingChanges.has(key)) return null;
  pendingOwnListingChanges.add(key);
  const current = ()=>state.user?.id === userId && authProjectionRevision === revision;
  try{
    if(!(window.SB && SB.enabled())) throw new Error("Backend unavailable");
    let saved;
    if(remove) saved = await SB.deleteListing(listing.id);
    else if(renew && SB.confirmListingAvailable) saved = await SB.confirmListingAvailable(listing.id);
    else saved = await SB.updateListing({...listing, ...patch});
    if(!current()) return null;
    if(!saved) throw new Error("Listing change was not saved");
    return saved;
  }catch(err){
    console.warn("[listing save]", err);
    if(!current()) return null;
    showToast(state.lang === "fr"
      ? "Échec de l'enregistrement. Vérifiez votre connexion et réessayez."
      : "Save failed. Check your connection and try again.");
    return null;
  }finally{
    pendingOwnListingChanges.delete(key);
  }
}

async function confirmListingAvailable(id, e){
  if(e) e.stopPropagation();
  const l = [...L, ...userListings].find(x=>idKey(x.id)===idKey(id));
  if(!l || !isOwnListing(l)) return;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + LISTING_ACTIVE_DAYS * 86400000).toISOString();
  const patch = {
    sold:false,
    reserved:false,
    status:"active",
    expiresAt,
    renewalRequestedAt:null,
    renewalResponseAt:now.toISOString(),
    expiredAt:null
  };
  const saved = await saveOwnListingChange(l, patch, {renew:true});
  if(!saved) return false;
  syncOwnListingPatch(id, {...patch, ...saved});
  persistState();
  render();
  closeNotifPanel();
  showToast(state.lang==="fr" ? "Annonce gardée en ligne pour 30 jours." : "Listing kept online for 30 days.");
  return true;
}

async function setOwnListingSold(id, sold, e){
  if(e) e.stopPropagation();
  const l = L.find(x=>idKey(x.id)===idKey(id));
  if(!l || !isOwnListing(l)) return;
  const patch = {sold:!!sold, reserved:false, status:sold ? "sold" : "active"};
  const saved = await saveOwnListingChange(l, patch);
  if(!saved) return false;
  syncOwnListingPatch(id, {...patch, ...saved});
  persistState();
  render();
  refreshOpenProfile();
  if(document.querySelector("#detailModal.open")) openListing(l.id, false);
  if(sold){
    const limit = listingLimitFor(state.user);
    const left = Number.isFinite(limit) ? Math.max(0, limit - activeUserListingCount()) : null;
    showToast(left === null
      ? (state.lang==="fr" ? "Marqué comme vendu." : "Marked as sold.")
      : (state.lang==="fr" ? `Vendu ! Il vous reste ${left} annonce(s).` : `Sold! You have ${left} listing(s) left.`));
  }else{
    showToast(state.lang==="fr" ? "Remis en vente." : "Relisted.");
  }
}

// "Reserved": a buyer is on it (deposit, test drive, visit); the listing stays online with a badge.
async function setOwnListingReserved(id, reserved, e){
  if(e) e.stopPropagation();
  const l = L.find(x=>idKey(x.id)===idKey(id));
  if(!l || !isOwnListing(l)) return;
  const patch = {reserved:!!reserved, sold:false, status:reserved ? "reserved" : "active"};
  const saved = await saveOwnListingChange(l, patch);
  if(!saved) return false;
  syncOwnListingPatch(id, {...patch, ...saved});
  persistState();
  render();
  refreshOpenProfile();
  if(document.querySelector("#detailModal.open")) openListing(l.id, false);
  showToast(reserved ? (state.lang==="fr" ? "Marqué comme réservé." : "Marked as reserved.") : (state.lang==="fr" ? "De nouveau disponible." : "Available again."));
  return true;
}

async function deleteOwnListing(id, e){
  if(e) e.stopPropagation();
  const l = L.find(x=>idKey(x.id)===idKey(id));
  if(!l || !isOwnListing(l)) return;
  const ok = window.confirm(state.lang==="fr"
    ? "Supprimer définitivement cette annonce ? Pour une vente terminée, préférez « Marquer comme vendu »."
    : "Permanently delete this listing? For a completed sale, use “Mark as sold” instead.");
  if(!ok) return false;
  if(!await saveOwnListingChange(l, null, {remove:true})) return false;
  const idx = L.findIndex(x=>idKey(x.id)===idKey(id));
  if(idx >= 0) L.splice(idx, 1);
  userListings = userListings.filter(x=>idKey(x.id)!==idKey(id));
  state.favs.delete(idKey(id));
  removeListingExpiryNotifications(id);
  persistState();
  closeModal("detailModal");
  render();
  refreshOpenProfile();
  showToast(state.lang==="fr" ? "Annonce supprimée." : "Listing deleted.");
  return true;
}

// "Sold" from the 30-day renewal reminder: unlike the general "mark as
// sold" toggle elsewhere (which just tags status=sold and keeps it
// visible), confirming a sale from the reminder removes the listing
// outright — the whole point of the reminder is to keep sold items off
// the site instead of accumulating.
async function markSoldAndRemove(id, e){
  if(e) e.stopPropagation();
  const l = [...L, ...userListings].find(x=>idKey(x.id)===idKey(id));
  if(!l || !isOwnListing(l)) return;
  if(!await saveOwnListingChange(l, null, {remove:true})) return false;
  const idx = L.findIndex(x=>idKey(x.id)===idKey(id));
  if(idx >= 0) L.splice(idx, 1);
  userListings = userListings.filter(x=>idKey(x.id)!==idKey(id));
  state.favs.delete(idKey(id));
  removeListingExpiryNotifications(id);
  persistState();
  closeModal("detailModal");
  closeNotifPanel();
  render();
  showToast(state.lang==="fr" ? "Vendu — annonce retirée du site." : "Sold — listing removed from the site.");
  return true;
}

function ownerActionBarHTML(l){
  if(!isOwnListing(l)) return "";
  const p = idKey(l.id);
  const sold = listingIsSold(l);
  return `<div class="owner-bar" data-click="stopEventPropagation" data-click-args='${dataArgs(["__EVENT__"])}'>
    <span class="owner-bar-tag">${state.lang==="fr" ? "Votre annonce" : "Your listing"}</span>
    ${sold
      ? `<button type="button" class="owner-btn" data-click="setOwnListingSold" data-click-args='${dataArgs([p, false, "__EVENT__"])}'>${state.lang==="fr" ? "Remettre en vente" : "Relist"}</button>`
      : `<button type="button" class="owner-btn sold" data-click="setOwnListingSold" data-click-args='${dataArgs([p, true, "__EVENT__"])}'>${state.lang==="fr" ? "Marquer comme vendu" : "Mark as sold"}</button>`}
    ${sold ? "" : `<button type="button" class="owner-btn" data-click="setOwnListingReserved" data-click-args='${dataArgs([p, !l.reserved, "__EVENT__"])}'>${l.reserved ? (state.lang==="fr" ? "Remettre disponible" : "Mark available") : (state.lang==="fr" ? "Marquer réservé" : "Mark reserved")}</button>`}
    <button type="button" class="owner-btn" data-click="openEditListing" data-click-args='${dataArgs([p, "__EVENT__"])}'>${state.lang==="fr" ? "Modifier" : "Edit"}</button>
    <button type="button" class="owner-btn danger" data-click="deleteOwnListing" data-click-args='${dataArgs([p, "__EVENT__"])}'>${state.lang==="fr" ? "Supprimer" : "Delete"}</button>
  </div>`;
}

Object.assign(window, { confirmListingAvailable, setOwnListingSold, setOwnListingReserved, deleteOwnListing });

function selectAccountPlan(plan, btn){
  const type = plan === "personal-free" ? "personal" : "business";
  const accountType = document.getElementById("accountType");
  const accountPlan = document.getElementById("accountPlan");
  if(accountType) accountType.value = type;
  if(accountPlan) accountPlan.value = plan;
  document.querySelectorAll(".plan-card").forEach(card=>card.setAttribute("aria-pressed", card===btn));
  const submit = document.querySelector("#accountModal .auth-card button[type=submit]");
  if(submit) submit.textContent = isPaidPlan(plan) ? t().continueToPayment : t().accountSubmit;
  toggleBusinessFields(type);
}

function toggleBusinessFields(type){
  const field = document.getElementById("businessNameField");
  const input = document.getElementById("businessName");
  const extra = document.getElementById("businessExtraFields");
  const isBusiness = type === "business";
  if(field) field.hidden = !isBusiness;
  if(input) input.required = isBusiness;
  if(extra) extra.classList.toggle("show", isBusiness);
}

async function hashPassword(value){
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,"0")).join("");
}

/* ---- Supabase auth : projette l'identité Supabase dans state.user ----
   Toute l'app lit state.user ; on garde donc exactement la même forme,
   qu'on vienne d'un compte local (démo) ou de Supabase. Le champ
   `provider:"supabase"` sert à savoir quelle session déconnecter. */
async function applySupabaseUser(sbUser){
  if(!sbUser) return null;
  if(state.user?.id !== sbUser.id) clearAccountMessaging();
  const revision = ++authProjectionRevision;
  let profile = null;
  try { profile = await SB.fetchProfile(sbUser.id); } catch(e){}
  if(revision !== authProjectionRevision) return null;
  const meta = sbUser.user_metadata || {};
  const identityData = (sbUser.identities && sbUser.identities[0] && sbUser.identities[0].identity_data) || {};
  // Google/Apple renvoient la photo de profil sous des noms différents selon
  // l'endroit où Supabase l'expose (user_metadata ou identities bruts).
  const oauthAvatar = meta.avatar_url || meta.picture || identityData.avatar_url || identityData.picture || null;
  if(!profile && window.SB && SB.enabled()){
    try {
      profile = await SB.upsertProfile({
        name: meta.name || (sbUser.email || "").split("@")[0],
        account_type: meta.account_type || "personal",
        account_plan: meta.account_plan || "personal-free",
        business_name: meta.business_name || null,
        phone: meta.phone || null,
        avatar_url: oauthAvatar
      });
    } catch(e){}
  } else if(profile && !profile.avatar_url && oauthAvatar && window.SB && SB.enabled()){
    // Compte existant sans photo : on récupère celle du fournisseur OAuth une
    // seule fois. Ne s'exécute jamais si l'utilisateur a déjà choisi une photo.
    try { profile = (await SB.upsertProfile({ avatar_url: oauthAvatar })) || profile; } catch(e){}
  }
  // Inscription par code email : le trigger SQL crée le profil avec le nom
  // seul. On recopie une fois les infos pro saisies à l'inscription, tant
  // que le profil n'en contient aucune.
  if(profile && meta.account_type === "business" && profile.account_type !== "business" && !profile.business_name && window.SB && SB.enabled()){
    try {
      profile = (await SB.upsertProfile({
        account_type: "business",
        business_name: meta.business_name || null,
        phone: profile.phone || meta.phone || null
      })) || profile;
    } catch(e){}
  }
  const accountType = (profile && profile.account_type) || meta.account_type || "personal";
  if(revision !== authProjectionRevision) return null;
  if(profile?.account_type === "business" && !profile.pro_trial_started_at && profile.subscription_status !== "active"){
    try { const activated = await SB.upsertProfile({account_type:"business"}); if(activated) profile = activated; } catch(e){}
    if(revision !== authProjectionRevision) return null;
  }
  state.user = normalizeUser({
    id: sbUser.id,
    provider: "supabase",
    email: sbUser.email || "",
    verifiedEmail: !!(sbUser.email_confirmed_at || sbUser.confirmed_at),
    name: (profile && profile.name) || meta.name || (sbUser.email || "").split("@")[0],
    accountType,
    accountPlan: (profile && profile.account_plan) || (accountType === "business" ? "pro-starter" : "personal-free"),
    subscriptionStatus: (profile && profile.subscription_status) || (accountType === "business" ? "inactive" : "free"),
    subscriptionStarted: profile && profile.subscription_started,
    subscriptionCurrentPeriodEnd: profile && profile.subscription_current_period_end,
    subscriptionCancelAtPeriodEnd: profile && profile.subscription_cancel_at_period_end,
    stripeCustomerId: profile && profile.stripe_customer_id,
    paypalSubscriptionId: profile && profile.paypal_subscription_id,
    subscriptionProvider: profile && profile.subscription_provider,
    proTrialStartedAt: profile && profile.pro_trial_started_at,
    businessName: (profile && profile.business_name) || "",
    businessPhone: (profile && profile.phone) || "",
    businessWhatsapp: (profile && profile.business_whatsapp) || "",
    businessWebsite: (profile && profile.business_website) || "",
    role: (profile && profile.role) || "user",
    avatarUrl: (profile && profile.avatar_url) || oauthAvatar || null,
    businessLogo: (profile && profile.business_logo) || ""
  });
  await loadBlockedUsers();
  if(revision !== authProjectionRevision) return null;
  persistState();
  schedulePushInvite();
  return state.user;
}

async function createAccount(e){
  e.preventDefault();
  const email = document.getElementById("accountEmail").value.trim();
  const key = email.toLowerCase();
  const password = document.getElementById("accountPassword").value;
  const confirmation = document.getElementById("accountPasswordConfirm").value;
  const error = document.getElementById("createAccountError");
  const accountType = document.getElementById("accountType").value;
  const accountPlan = document.getElementById("accountPlan").value;
  const businessName = accountType === "business" ? document.getElementById("businessName")?.value.trim() || "" : "";
  const businessPhone = accountType === "business" ? document.getElementById("businessPhone")?.value.trim() || "" : "";
  const businessWhatsapp = accountType === "business" ? document.getElementById("businessWhatsapp")?.value.trim() || "" : "";
  const businessWebsite = accountType === "business" ? document.getElementById("businessWebsite")?.value.trim() || "" : "";
  const businessLogo = accountType === "business" ? document.getElementById("businessLogo")?.value.trim() || "" : "";
  const useSupabase = !!(window.SB && SB.enabled());
  if(!useSupabase && !isLocalDevHost()){
    error.textContent = state.lang === "fr" ? "Service de compte temporairement indisponible." : "Account service is temporarily unavailable.";
    return false;
  }
  if(!useSupabase && usersByEmail[key]){
    error.textContent = t().emailExists;
    return false;
  }
  if(password !== confirmation){
    error.textContent = t().passwordMismatch;
    return false;
  }

  // Compte particulier gratuit via Supabase. Les plans Pro payants restent
  // sur le parcours démo local tant que Stripe n'est pas branché (slice suivante).
  if(useSupabase){
    error.textContent = "";
    const signupPlan = "personal-free";
    if(isPaidPlan(accountPlan)) sessionStorage.setItem("bst-selected-pro-plan", accountPlan);
    const name = document.getElementById("accountName").value.trim();
    let result;
    const submitButton = document.querySelector('#signupSubmitRow button[type="submit"]');
    const submitLabel = submitButton?.textContent || "";
    if(submitButton){
      submitButton.disabled = true;
      submitButton.classList.add("is-loading");
      submitButton.setAttribute("aria-busy", "true");
      submitButton.textContent = state.lang === "fr" ? "Création du compte…" : "Creating account…";
    }
    try{
      result = await SB.signUpWithCode(email, password, {
        name, account_type: accountType, account_plan: signupPlan,
        business_name: businessName, phone: businessPhone
      });
    }catch(e){ result = {error:{message:"Account service unavailable"}}; }
    finally{
      if(submitButton){
        submitButton.disabled = false;
        submitButton.classList.remove("is-loading");
        submitButton.removeAttribute("aria-busy");
        submitButton.textContent = submitLabel;
      }
    }
    const { data, error: sbErr } = result || {error:{}};
    if(sbErr){
      // Keep existing-account status private, but surface safe operational
      // errors so users know whether to retry, change their password, or log in.
      const code = sbErr.code || "";
      const messages = state.lang === "fr" ? {
        password_rejected: "Ce mot de passe est refusé par le service. Essayez un mot de passe plus long.",
        email_delivery_failed: "Le compte n’a pas pu être finalisé car l’email de vérification n’a pas été envoyé. Réessayez plus tard.",
        signup_rate_limited: "Trop de tentatives de création de compte. Attendez une heure avant de réessayer.",
        captcha_failed: "La vérification anti-robot a échoué. Réessayez dans un instant.",
        service_unavailable: "Le service de création de compte est temporairement indisponible. Réessayez dans quelques instants.",
        invalid_email: "Vérifiez le format de votre adresse email et réessayez.",
        signup_failed: "Inscription impossible. Cette adresse a peut-être déjà un compte, y compris créé avec Google ou Apple : connectez-vous de cette façon, ou réinitialisez votre mot de passe."
      } : {
        password_rejected: "The service rejected this password. Try a longer password.",
        email_delivery_failed: "We could not finish creating the account because the verification email was not sent. Please try again later.",
        signup_rate_limited: "Too many signup attempts. Wait an hour before trying again.",
        captcha_failed: "The anti-robot check failed. Try again in a moment.",
        service_unavailable: "Account creation is temporarily unavailable. Please try again shortly.",
        invalid_email: "Check the email address format and try again.",
        signup_failed: "Signup could not be completed. This address may already have an account, including one created with Google or Apple: sign in that way, or reset your password."
      };
      error.textContent = messages[code] || (state.lang === "fr" ? "Inscription non terminée. Essayez la connexion plus bas ou réinitialisez votre mot de passe si cette adresse a déjà un compte." : "Signup could not be completed. Try signing in below, or reset your password if this address already has an account.");
      if(code === "signup_failed"){
        const signIn = document.createElement("button");
        signIn.type = "button";
        signIn.className = "auth-pricing-link";
        signIn.textContent = state.lang === "fr" ? "Aller à la connexion" : "Go to sign in";
        signIn.addEventListener("click", () => {
          const loginEmail = document.getElementById("loginEmail");
          loginEmail.value = email;
          loginEmail.scrollIntoView({block:"center"});
          loginEmail.focus({preventScroll:true});
        });
        error.append(" ", signIn);
      }
      error.scrollIntoView({block:"nearest"});
      return false;
    }
    if(data && data.session && data.user){
      const savedProfile = await SB.upsertProfile({ name, account_type: accountType, business_name: businessName, phone: businessPhone });
      // A name reserved for the team is refused as a whole save: keep the account type and phone; the name stays "Member" until changed in the profile.
      if(!savedProfile && /reserved/i.test(SB.lastProfileError || "")) await SB.upsertProfile({ account_type: accountType, phone: businessPhone });
      await applySupabaseUser(data.user);
      showToast(state.lang==="fr" ? "Compte créé" : "Account created");
      e.target.reset();
      selectAccountPlan("personal-free", document.querySelector(".plan-card"));
      completeAuth();
    } else {
      // Confirmation email activée : on garde l'email en attente et on
      // bascule le formulaire sur la saisie du code reçu par email.
      error.textContent = "";
      pendingSignupOtp = { email, password, name, accountType, accountPlan: signupPlan, userId: data?.user_id || "" };
      if(pendingSignupOtp.userId) savePendingSignup(pendingSignupOtp);
      document.getElementById("signupFields").hidden = true;
      document.getElementById("signupSubmitRow").hidden = true;
      document.getElementById("signupOtpStep").hidden = false;
      document.getElementById("signupOtpError").textContent = "";
      document.getElementById("signupOtpCode").value = "";
      document.getElementById("signupOtpCode").focus();
    }
    return false;
  }

  if(isPaidPlan(accountPlan)){
    error.textContent = "";
    pendingProSignup = {
      name:document.getElementById("accountName").value.trim(),
      email,
      key,
      accountType:"business",
      accountPlan,
      businessName,
      businessPhone,
      businessWhatsapp,
      businessWebsite,
      businessLogo,
      password,
      passwordHash:await hashPassword(password)
    };
    openPaymentModal({plan:accountPlan});
    return false;
  }
  state.user = normalizeUser(createUserProfile({
    name:document.getElementById("accountName").value.trim(),
    email,
    accountType,
    accountPlan,
    businessName,
    businessPhone,
    businessWhatsapp,
    businessWebsite,
    businessLogo
  }));
  state.user.passwordHash = await hashPassword(password);
  usersByEmail[key] = state.user;
  persistState();
  showToast(state.lang==="fr" ? "Compte créé" : "Account created");
  e.target.reset();
  selectAccountPlan("personal-free", document.querySelector(".plan-card"));
  completeAuth();
  return false;
}

async function confirmDemoPayment(e){
  e.preventDefault();
  if(window.SXM && SXM.isStore()){
    const plan = pendingSelectedProPlan || state.user?.accountPlan;
    if(await SXM.buy(plan)){ closeModal("paymentModal"); closeModal("accountModal"); showToast(t().paymentSuccess); }
    return false;
  }
  if(!isLocalDevHost()){
    const plan = pendingProSignup?.accountPlan || pendingSelectedProPlan || state.user?.accountPlan;
    if(!state.user || state.user.provider !== "supabase" || !window.SB || !SB.createSecureCheckout){
      document.getElementById("createAccountError").textContent = state.lang === "fr" ? "Créez ou connectez d'abord un compte, puis réessayez." : "Create or sign in to an account first, then try again.";
      closeModal("paymentModal");
      return false;
    }
    const error = document.getElementById("paymentStatusError");
    const button = e.submitter || e.currentTarget.querySelector('button[type="submit"]');
    if(error){ error.hidden = true; error.textContent = ""; }
    if(button){ button.disabled = true; button.setAttribute("aria-busy", "true"); }
    try {
      const checkout = await SB.createSecureCheckout(plan);
      if(checkout?.data?.url){ location.assign(checkout.data.url); return false; }
      const checkoutError = checkout?.error || {};
      const stripeCode = checkoutError.stripe?.code;
      let message = state.lang === "fr" ? "Le paiement n'a pas pu démarrer." : "Payment could not be started.";
      if(checkoutError.status === 401 || checkoutError.status === 403){
        message += state.lang === "fr" ? " Reconnectez-vous à votre compte, puis réessayez." : " Sign in again, then retry.";
      } else if(checkoutError.status === 429){
        message += state.lang === "fr" ? " Trop d'essais récents. Attendez quelques minutes avant de réessayer." : " Too many recent attempts. Wait a few minutes before retrying.";
      } else if(stripeCode && stripeCode !== "unknown"){
        message += (state.lang === "fr" ? " Réponse Stripe : " : " Stripe response: ") + stripeCode + ".";
      } else if(checkoutError.status){
        message += (state.lang === "fr" ? " Réponse du serveur : " : " Server response: ") + checkoutError.status + ".";
      } else {
        message += state.lang === "fr" ? " Vérifiez votre connexion et réessayez." : " Check your connection and retry.";
      }
      if(error){ error.textContent = message; error.hidden = false; }
      else showToast(message);
    } catch (checkoutFailure) {
      console.warn("[checkout] Could not start Stripe Checkout.", checkoutFailure?.message || "network error");
      if(error){
        error.textContent = state.lang === "fr"
          ? "Impossible de joindre le service de paiement. Vérifiez votre connexion et réessayez."
          : "Could not reach the payment service. Check your connection and retry.";
        error.hidden = false;
      } else showToast(state.lang === "fr" ? "Impossible de joindre le service de paiement." : "Could not reach the payment service.");
    } finally {
      if(button){ button.disabled = false; button.removeAttribute("aria-busy"); }
    }
    return false;
  }
  if(pendingProSignup){
    // Paiement démo local. Le vrai compte Pro Supabase doit passer par Stripe
    // ou une fonction serveur avant d'ecrire subscription_status en base.
    if(window.SB && SB.enabled() && window.ENABLE_SUPABASE_PAID_SIGNUP){
      const p = pendingProSignup;
      const { data, error: sbErr } = await SB.signUp(p.email, p.password, {
        name: p.name,
        account_type: "business",
        account_plan: p.accountPlan,
        business_name: p.businessName || null,
        phone: p.businessPhone || null
      });
      if(sbErr){
        document.getElementById("createAccountError").textContent = sbErr.message || t().emailExists;
        closeModal("paymentModal");
        return false;
      }
      pendingProSignup = null;
      showToast(t().paymentSuccess);
      const card = document.querySelector("#accountModal .auth-card");
      if(card) card.reset();
      selectAccountPlan("personal-free", document.querySelector(".plan-card"));
      closeModal("paymentModal");
      if(data && data.session && data.user){
        await SB.upsertProfile({
          name: p.name,
          account_type: "business",
          account_plan: p.accountPlan,
          business_name: p.businessName || null,
          business_phone: p.businessPhone || null,
          business_whatsapp: p.businessWhatsapp || null,
          business_website: p.businessWebsite || null,
          business_logo: p.businessLogo || null,
          subscription_status: "active",
          subscription_started: new Date().toISOString()
        });
        await applySupabaseUser(data.user);
        state.user.subscriptionStatus = "active";
        persistState();
        completeAuth();
      } else {
        closeModal("accountModal");
        showToast(state.lang==="fr"
          ? "Compte Pro créé - confirmez votre email puis connectez-vous."
          : "Pro account created - confirm your email, then sign in.");
      }
      return false;
    }
    if(usersByEmail[pendingProSignup.key]){
      document.getElementById("createAccountError").textContent = t().emailExists;
      closeModal("paymentModal");
      return false;
    }
    state.user = normalizeUser(createUserProfile(pendingProSignup));
    state.user.passwordHash = pendingProSignup.passwordHash;
    state.user.subscriptionStatus = "active";
    state.user.subscriptionStarted = new Date().toISOString();
    usersByEmail[pendingProSignup.key] = state.user;
    pendingProSignup = null;
    persistState();
    showToast(t().paymentSuccess);
    document.querySelector("#accountModal .auth-card").reset();
    selectAccountPlan("personal-free", document.querySelector(".plan-card"));
    closeModal("paymentModal");
    completeAuth();
    return false;
  }
  if(pendingPaymentExistingUser && state.user){
    state.user = normalizeUser(state.user);
    state.user.accountType = "business";
    state.user.accountPlan = pendingSelectedProPlan || state.user.accountPlan || "pro-starter";
    state.user.subscriptionStatus = "active";
    state.user.subscriptionStarted = new Date().toISOString();
    if(window.SB && SB.enabled() && state.user.provider === "supabase"){
      await SB.upsertProfile({
        account_type:"business",
        account_plan:state.user.accountPlan,
        subscription_status:"active",
        subscription_started:state.user.subscriptionStarted
      });
    }
    usersByEmail[state.user.email.toLowerCase()] = state.user;
    persistState();
    await applyAutomaticIncludedBoosts();
    showToast(t().paymentSuccess);
    closeModal("paymentModal");
    const next = pendingAfterPayment;
    pendingPaymentExistingUser = false;
    pendingAfterPayment = null;
    pendingSelectedProPlan = null;
    render();
    if(next === "post") openPostModal();
  }
  return false;
}

async function startPaypalSubscription(){
  const plan = pendingProSignup?.accountPlan || pendingSelectedProPlan || state.user?.accountPlan;
  const error = document.getElementById("paymentStatusError");
  const button = document.querySelector('[data-click="startPaypalSubscription"]');
  if(error){ error.hidden = true; error.textContent = ""; }
  if(!state.user || state.user.provider !== "supabase" || !window.SB || !SB.createPaypalSubscription){
    if(error){ error.textContent = state.lang === "fr" ? "Connectez-vous avec un compte vérifié avant de payer." : "Sign in with a verified account before paying."; error.hidden = false; }
    return;
  }
  if(button){ button.disabled = true; button.setAttribute("aria-busy","true"); }
  try {
    const checkout = await SB.createPaypalSubscription(plan);
    if(checkout?.data?.url){ location.assign(checkout.data.url); return; }
    const status = checkout?.error?.status;
    let message = state.lang === "fr" ? "PayPal n'a pas pu démarrer le paiement." : "PayPal could not start checkout.";
    if(status === 409) message = state.lang === "fr" ? "Un abonnement Pro est déjà actif sur ce compte." : "A Pro subscription is already active on this account.";
    else if(status === 401) message += state.lang === "fr" ? " Reconnectez-vous puis réessayez." : " Sign in again and retry.";
    else if(status === 429) message += state.lang === "fr" ? " Trop d'essais. Réessayez plus tard." : " Too many attempts. Try again later.";
    else if(status) message += (state.lang === "fr" ? " Code serveur : " : " Server code: ") + status + ".";
    if(error){ error.textContent = message; error.hidden = false; } else showToast(message);
  } catch (failure) {
    if(error){ error.textContent = state.lang === "fr" ? "Impossible de joindre PayPal. Vérifiez votre connexion et réessayez." : "Could not reach PayPal. Check your connection and retry."; error.hidden = false; }
  } finally {
    if(button){ button.disabled = false; button.removeAttribute("aria-busy"); }
  }
}

async function socialAuth(provider, mode){
  const providerLabels = {google:"Google", apple:"Apple"};
  if(!providerLabels[provider]){
    showToast(state.lang==="fr" ? "Ce mode de connexion n'est pas disponible." : "This sign-in method is not available.");
    return;
  }
  if(!(window.SB && SB.enabled())){
    showToast(state.lang==="fr" ? "Connexion sociale indisponible hors ligne." : "Social login unavailable offline.");
    return;
  }
  const enabledProviders = window.SUPABASE_OAUTH_PROVIDERS || {};
  if(!enabledProviders[provider]){
    const providerName = providerLabels[provider];
    showToast(state.lang==="fr"
      ? `${providerName} login doit d'abord être activé dans Supabase.`
      : `${providerName} login must be enabled in Supabase first.`);
    return;
  }
  // Social sign-up creates an account without submitting the signup form, so
  // it must not skip the 18+ / Terms checkbox that the email path requires.
  // Only the "create account" buttons pass mode "signup"; returning users
  // signing in with Google/Apple from the same modal are not blocked.
  if(mode === "signup" && !confirmSocialSignupConsent("accountTermsConsent")) return;
  const { data, error } = await SB.signInWithOAuth(provider);
  if(error){
    // Closing the sign-in sheet is a choice, not a failure worth a message.
    if(error.code !== "CANCELLED") showToast(error.message || (state.lang==="fr" ? "Connexion impossible." : "Could not sign in."));
    return;
  }
  // Web: Supabase redirige vers ce même onglet; onAuthChange() reprend la main au retour.
  // Apps iOS / Android: la connexion se termine sans quitter la page, donc
  // aucun rechargement ne referme l'écran de connexion.
  if(data && data.session && data.user) await finishInAppSocialAuth(data.user);
}

async function finishInAppSocialAuth(sbUser){
  // onAuthChange() is already loading this account. Loading it again here
  // would cancel that run and the refreshes that follow it, so only step in
  // if it has not finished after a few seconds.
  const deadline = Date.now() + 6000;
  while(state.user?.id !== sbUser.id && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 100));
  if(state.user?.id !== sbUser.id){
    try { await applySupabaseUser(sbUser); } catch(e){}
  }
  if(state.user?.id !== sbUser.id){
    showToast(state.lang==="fr" ? "Connexion impossible." : "Could not sign in.");
    return;
  }
  if(sessionStorage.getItem("bst-auth-intent") === "pro"){ continuePendingProGoogle(); return; }
  showToast(t().loginToast);
  completeAuth();
}

function confirmSocialSignupConsent(id){
  const consent = document.getElementById(id);
  if(consent?.checked) return true;
  if(!consent) return false;
  const error = document.getElementById(consent.getAttribute("aria-describedby"));
  if(error){
    error.textContent = state.lang==="fr"
      ? "Cochez d'abord la case confirmant que vous avez 18 ans ou plus et acceptez les Conditions."
      : "First tick the box confirming you are 18 or older and agree to the Terms.";
    error.hidden = false;
  }
  consent.scrollIntoView({block:"nearest"});
  consent.focus({preventScroll:true});
  return false;
}

function startProSocialAuth(provider){
  if(!confirmSocialSignupConsent("proTermsConsent")) return;
  sessionStorage.setItem("bst-auth-intent", "pro");
  sessionStorage.setItem("bst-auth-provider", provider);
  socialAuth(provider);
}

function startProGoogleAuth(){
  startProSocialAuth("google");
}

async function continuePendingProGoogle(){
  if(sessionStorage.getItem("bst-auth-intent") !== "pro") return;
  sessionStorage.removeItem("bst-auth-intent");
  sessionStorage.removeItem("bst-auth-provider");
  await activateProTrial();
}

function continueSelectedProPlan(){
  const plan = sessionStorage.getItem("bst-selected-pro-plan");
  if(!plan || !ACCOUNT_PLANS[plan]) return;
  sessionStorage.removeItem("bst-selected-pro-plan");
  if(proTrialActive()){ openProfile(); return; }
  openPaymentModal({existingUser:true, plan});
}

async function confirmSignupCode(){
  if(!pendingSignupOtp) return;
  const code = document.getElementById("signupOtpCode").value.trim();
  const otpError = document.getElementById("signupOtpError");
  if(!code){ otpError.textContent = t().otpInvalid; return; }
  const confirmButton = document.querySelector('#signupOtpStep [data-click="confirmSignupCode"]');
  if(confirmButton?.disabled) return;
  const confirmLabel = confirmButton?.textContent || "";
  if(confirmButton) confirmButton.disabled = true;
  try {
    otpError.textContent = "";
    let result;
    try { result = await SB.verifySignupCode(pendingSignupOtp.email, pendingSignupOtp.userId, code, pendingSignupOtp.password); }
    catch(e){ result = {error:{code:"service_unavailable"}}; }
    if(result?.error || result?.data?.confirmed !== true){
      const code = result?.error?.code || "service_unavailable";
      const messages = state.lang === "fr" ? {
        invalid_or_expired_code: "Code invalide ou expiré. Utilisez le code du dernier email reçu ; chaque renvoi invalide le précédent.",
        verification_rate_limited: "Trop de tentatives. Attendez 15 minutes ou demandez un nouveau code.",
        service_unavailable: "Impossible de vérifier le code pour le moment. Réessayez dans quelques instants.",
        confirmation_unavailable: "Le code a été accepté, mais l’activation du compte n’a pas abouti. Réessayez dans quelques instants.",
        password_required: "Pour votre sécurité, recommencez l’inscription avec votre mot de passe."
      } : {
        invalid_or_expired_code: "Invalid or expired code. Use the code in your latest email; requesting another code invalidates the previous one.",
        verification_rate_limited: "Too many attempts. Wait 15 minutes or request a new code.",
        service_unavailable: "The code could not be checked right now. Please try again shortly.",
        confirmation_unavailable: "The code was accepted, but account activation did not finish. Please try again shortly.",
        password_required: "For your security, please start the signup again with your password."
      };
      otpError.textContent = messages[code] || (state.lang === "fr" ? "Le code n’a pas pu être vérifié. Vérifiez le dernier email reçu et réessayez." : "The code could not be verified. Check your latest email and try again.");
      return;
    }
    const { email, password } = pendingSignupOtp;
    // Only promise "Signing in…" when we actually have the password to do it.
    // After a reload the pending state is restored without the password
    // (savePendingSignup never persists it), so we skip the doomed attempt and
    // send the user straight to the password form below.
    if(password && confirmButton) confirmButton.textContent = state.lang === "fr" ? "Connexion en cours…" : "Signing in…";
    let signInResult;
    try { signInResult = password ? await SB.signIn(email, password) : {error:{code:"password_required"}}; }
    catch(e){ signInResult = {error:e}; }
    pendingSignupOtp = null;
    clearPendingSignup();
    const form = document.getElementById("signupOtpStep").closest("form");
    if(form) form.reset();
    document.getElementById("signupFields").hidden = false;
    document.getElementById("signupSubmitRow").hidden = false;
    document.getElementById("signupOtpStep").hidden = true;
    if(!signInResult?.error && signInResult?.data?.session && signInResult.data.user){
      let applied = null;
      try {
        applied = await applySupabaseUser(signInResult.data.user);
        if(!applied && state.user?.id !== signInResult.data.user.id) applied = await applySupabaseUser(signInResult.data.user);
      } catch(e) { /* The sign-in session exists; offer the login form if projection fails. */ }
      if(applied || state.user?.id === signInResult.data.user.id){
        showToast(t().otpConfirmed);
        completeAuth();
        return;
      }
    }
    document.getElementById("loginEmail").value = email;
    document.getElementById("loginPassword").value = "";
    document.getElementById("loginError").textContent = !password
      ? (state.lang === "fr"
        ? "Adresse email confirmée. Votre compte est prêt : connectez-vous avec votre mot de passe ci-dessous."
        : "Email confirmed. Your account is ready: sign in with your password below.")
      : state.lang === "fr"
      ? "Adresse email confirmée. La connexion automatique n'a pas abouti : connectez-vous avec votre mot de passe ci-dessous."
      : "Email confirmed. Automatic sign-in could not finish: sign in with your password below.";
    document.querySelector(".email-login-card")?.scrollIntoView({block:"center", behavior:"smooth"});
  } finally {
    if(confirmButton){ confirmButton.disabled = false; confirmButton.textContent = confirmLabel; }
  }
}

async function resendSignupCode(){
  const signup = pendingSignupOtp;
  const button = document.querySelector('#signupOtpStep [data-click="resendSignupCode"]');
  if(!signup || button.disabled) return;
  const otpError = document.getElementById("signupOtpError");
  const label = button.textContent;
  const french = state.lang === "fr";
  button.disabled = true;
  button.textContent = french ? "Envoi du code…" : "Sending code…";
  otpError.textContent = "";
  let result;
  try {
    result = await SB.resendSignupCode(signup.email, signup.userId);
  } catch (_) {
    result = {error: {}};
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
  if(pendingSignupOtp !== signup) return;
  if(!result.error){
    showToast(t().otpResent);
    return;
  }
  const messages = french ? {
    already_confirmed: "Adresse email déjà confirmée. Connectez-vous avec votre mot de passe ci-dessous.",
    signup_rate_limited: "Trop de demandes de code. Attendez une heure avant de réessayer.",
    captcha_failed: "La vérification anti-robot a échoué. Réessayez dans un instant."
  } : {
    already_confirmed: "Email already confirmed. Sign in with your password below.",
    signup_rate_limited: "Too many code requests. Wait an hour before trying again.",
    captcha_failed: "The anti-bot check failed. Try again in a moment."
  };
  otpError.textContent = messages[result.error.code] || (french
    ? "Le code n’a pas pu être renvoyé. Réessayez dans quelques instants."
    : "The code could not be resent. Please try again shortly.");
}

function openPasswordReset(){
  const resetUrl = new URL(location.href);
  const resetMode = resetUrl.searchParams.get("reset") === "1";
  // Consume the one-time UI instruction so refreshing does not reopen it.
  // Preserve the auth code and other query/hash data for session handling.
  if(resetMode){
    resetUrl.searchParams.delete("reset");
    history.replaceState(history.state, "", resetUrl.pathname + resetUrl.search + resetUrl.hash);
  }
  const requestForm = document.getElementById("passwordResetRequestForm");
  const completeForm = document.getElementById("passwordResetCompleteForm");
  if(requestForm) requestForm.hidden = resetMode;
  if(completeForm) completeForm.hidden = !resetMode;
  document.getElementById("passwordResetRequestError").textContent = "";
  document.getElementById("passwordResetCompleteError").textContent = "";
  openModal("passwordResetModal");
}

async function requestPasswordReset(e){
  e.preventDefault();
  const email = document.getElementById("passwordResetEmail").value.trim();
  const message = document.getElementById("passwordResetRequestError");
  if(!window.SB || !SB.requestPasswordReset){
    message.textContent = state.lang === "fr" ? "Service indisponible." : "Service unavailable.";
    return false;
  }
  let result;
  try{ result = await SB.requestPasswordReset(email); }catch(e){ result = {error:{}}; }
  if(!result || result.error){
    message.textContent = state.lang === "fr" ? "Demande non envoyée. Réessayez dans quelques instants." : "Request could not be sent. Please try again shortly.";
    return false;
  }
  // Deliberately identical for existing and unknown addresses.
  message.textContent = state.lang === "fr" ? "Si la récupération est possible, vérifiez votre email. Si aucun lien n'arrive, réessayez plus tard." : "If recovery is available, check your email. If no link arrives, try again later.";
  return false;
}

async function completePasswordReset(e){
  e.preventDefault();
  const password = document.getElementById("passwordResetNew").value;
  const confirmation = document.getElementById("passwordResetConfirm").value;
  const message = document.getElementById("passwordResetCompleteError");
  if(password.length < 8 || password !== confirmation){
    message.textContent = state.lang === "fr" ? "Utilisez au moins 8 caractères et confirmez le mot de passe." : "Use at least 8 characters and confirm the password.";
    return false;
  }
  let result;
  try{ result = await SB.updatePasswordAndRevokeSessions(password); }catch(e){ result = {error:{}}; }
  if(!result || result.error){
    const authError = result && result.error || {};
    const authReason = String(authError.code || "") + " " + String(authError.message || "");
    if(/session.*missing|auth session|expired|invalid.*token|flow.?state|pkce/i.test(authReason)){
      message.textContent = state.lang === "fr" ? "Ce lien de réinitialisation est expiré ou invalide. Demandez un nouveau lien depuis cette application, puis ouvrez le dernier email reçu." : "This recovery link is expired or invalid. Request a new link from this app, then open the newest email.";
    }else if(/network|fetch|timeout|offline/i.test(authReason)){
      message.textContent = state.lang === "fr" ? "Connexion impossible. Vérifiez votre connexion Internet et réessayez." : "Could not connect. Check your internet connection and try again.";
    }else{
      message.textContent = state.lang === "fr" ? "Le mot de passe n'a pas pu être modifié. Demandez un nouveau lien depuis cette application et utilisez le dernier email reçu." : "The password could not be changed. Request a new link from this app and use the newest email.";
    }
    return false;
  }
  closeModal("passwordResetModal");
  history.replaceState({}, "", location.pathname);
  const successMessage = result.sessionRevocationWarning
    ? (state.lang === "fr" ? "Mot de passe modifié. La déconnexion des autres appareils n'a pas pu être confirmée." : "Password changed. Sign-out on other devices could not be confirmed.")
    : (state.lang === "fr" ? "Mot de passe modifié. Reconnectez-vous." : "Password changed. Please sign in again.");
  showToast(successMessage);
  return false;
}

async function loginAccount(e){
  e.preventDefault();
  const email = document.getElementById("loginEmail").value.trim();
  const key = email.toLowerCase();
  const error = document.getElementById("loginError");
  const password = document.getElementById("loginPassword").value;

  if(window.SB && SB.enabled()){
    let result;
    try{ result = await SB.signIn(email, password); }catch(e){ result = {error:{}}; }
    const { data, error: sbErr } = result || {error:{}};
    if(!sbErr && data && data.user){
      await applySupabaseUser(data.user);
      // Auth events can project the same session concurrently. Only finish
      // once the authenticated identity is actually applied.
      if(state.user?.id !== data.user.id) return false;
      e.target.reset();
      if(document.getElementById("accountModal")?.classList.contains("open")){
        completeAuth();
        showToast(t().loginToast);
      }
      return false;
    }
    if(isLocalDevHost() && ADMIN_EMAILS.has(key)){
      state.user = createLocalAdminUser(key);
      usersByEmail[key] = state.user;
      persistState();
      showToast(t().loginToast);
      e.target.reset();
      completeAuth();
      return false;
    }
    // Production never falls back to browser-stored accounts and never
    // exposes provider-specific authentication errors. A failed anti-bot
    // check says nothing about the account, and calling it a wrong password
    // sends people round the same challenge again.
    if(!isLocalDevHost()){
      error.textContent = sbErr && sbErr.code === "captcha_failed" && window.Captcha && Captcha.failureMessage
        ? Captcha.failureMessage(state.lang)
        : t().invalidLogin;
      return false;
    }
    // Localhost only: retain the demo-account fallback for QA.
    if(!usersByEmail[key]){
      error.textContent = t().invalidLogin;
      return false;
    }
  }

  const existing = usersByEmail[key];
  if(!existing){
    error.textContent = t().invalidLogin;
    return false;
  }
  const passwordHash = await hashPassword(document.getElementById("loginPassword").value);
  if(existing.passwordHash && existing.passwordHash !== passwordHash){
    error.textContent = t().invalidLogin;
    return false;
  }
  state.user = normalizeUser(existing);
  if(!state.user.passwordHash) state.user.passwordHash = passwordHash;
  usersByEmail[key] = state.user;
  persistState();
  showToast(t().loginToast);
  e.target.reset();
  completeAuth();
  return false;
}

function buildPostForm(listing=null){
  postFormRevision++;
  clearTimeout(draftSaveTimer);
  postPhotoRevision++;
  postPhotosPending = false;
  selectedPostThumbnails = listing?.photos?.map((src, i)=>listing.thumbPhotos?.[i] || src) || [];
  const submit = document.getElementById("postSubmitBtn");
  if(submit) submit.disabled = false;
  const form = document.getElementById("postForm");
  if(form) form.reset();
  selectedPostPhotos = listing?.photos ? [...listing.photos] : [];
  selectedPostFiles = selectedPostPhotos.map(()=>null);
  selectedPostThumbFiles = selectedPostPhotos.map(()=>null);
  document.getElementById("photoPreview").innerHTML = "";
  document.getElementById("newPhotos").value = "";
  wirePostFormEvents();
  document.getElementById("newCat").innerHTML = `<option value="">${state.lang==="fr" ? "Choisissez une catégorie" : "Choose a category"}</option>` +
    CATS.filter(c=>c.id!=="all").map(c=>`<option value="${c.id}">${c[state.lang]}</option>`).join("");
  document.getElementById("newCond").innerHTML = CONDS.map(c=>
    `<option value="${c.id}">${c[state.lang]}</option>`).join("");
  buildPostSubcats();
  buildPostAreas();
  buildVehicleSelectors();
  if(listing) fillPostForm(listing);
  applyPostFieldProfile();
  renderPhotoPreview();
  setPostModalMode(!!listing);
}

function fillPostForm(l){
  document.getElementById("newTitle").value = l.t || "";
  const wantedBox = document.getElementById("postKindWanted");
  if(wantedBox) wantedBox.checked = !!l.wanted;
  document.getElementById("newSellerPhone").value = l.sellerPhone || "";
  document.getElementById("newCat").value = l.cat || "";
  buildPostSubcats();
  if(l.sub && !document.getElementById("newSubcatField").hidden) document.getElementById("newSubcat").value = l.sub;
  buildPostAreas();
  if(l.area) document.getElementById("newArea").value = l.area;
  syncPostSideFromArea();
  applyPostFieldProfile();
  if(document.getElementById("newPrice")) document.getElementById("newPrice").value = l.price || (l.cur === "usd" ? l.usd : l.eur) || "";
  if(document.getElementById("newCur")) document.getElementById("newCur").value = l.cur || (l.side === "nl" ? "usd" : "eur");
  if(l.cond && document.getElementById("newCond")) document.getElementById("newCond").value = l.cond;
  document.getElementById("newNegotiable").checked = !!l.negotiable;
  document.getElementById("newUrgent").checked = !!l.urgent;
  document.getElementById("newSafeMeet").checked = l.safeMeet !== false;
  document.getElementById("newDesc").value = typeof l.details?.own === "string" ? l.details.own : (l.desc || "");
  window.refreshPostDescCount?.();
  fillPostExtraFields(l);
  if(l.vehicle){
    document.getElementById("newVehicleYear").value = l.vehicle.year || "";
    document.getElementById("newVehicleKm").value = l.vehicle.km || "";
    document.getElementById("newVehicleColor").value = l.vehicle.color || "";
    document.getElementById("newVehicleFuel").value = l.vehicle.fuel || "gas";
    document.getElementById("newVehicleTransmission").value = l.vehicle.transmission || "automatic";
  }
}

function wirePostFormEvents(){
  if(window.__postFormEventsWired) return;
  window.__postFormEventsWired = true;
  document.getElementById("newCat")?.addEventListener("change", buildPostSubcats);
  document.getElementById("newSubcat")?.addEventListener("change", handlePostSubcatChange);
  ["newTitle","newDesc","newCat","newSubcat"].forEach(id=>document.getElementById(id)?.addEventListener(id.startsWith("new") && id !== "newCat" && id !== "newSubcat" ? "input" : "change", renderPostCategorySuggestion));
  document.getElementById("newArea")?.addEventListener("change", syncPostSideFromArea);
  const form = document.getElementById("postForm");
  if(form){
    form.addEventListener("input", scheduleDraftSave);
    form.addEventListener("change", scheduleDraftSave);
    // The browser blocks a submit with a required field missing, and its
    // own hint is easy to miss or absent inside the apps: name the field.
    form.addEventListener("invalid", event => showMissingPostField(event.target), true);
    form.addEventListener("input", event => event.target.closest(".field")?.classList.remove("missing"));
    form.addEventListener("change", event => event.target.closest(".field")?.classList.remove("missing"));
  }
}

let missingPostFieldShown = false;
function showMissingPostField(target, message){
  // One submit reports every invalid field; point at the first only.
  if(missingPostFieldShown) return;
  missingPostFieldShown = true;
  setTimeout(() => { missingPostFieldShown = false; }, 400);
  const field = target.closest(".field") || target;
  const label = field.querySelector("label")?.textContent.trim() || "";
  field.classList.add("missing");
  field.scrollIntoView({block:"center", behavior:"smooth"});
  showToast(message || (state.lang==="fr"
    ? `Pour publier, complétez le champ « ${label} ».`
    : `To publish, fill in "${label}".`));
}

/* ---------------- OFFLINE DRAFT (post flow) ----------------
 * Autosaves the in-progress listing (fields + compressed photos) to IndexedDB
 * so a dropped connection or a closed tab doesn't lose the work. Only for NEW
 * listings — never while editing an existing one. */
let draftSaveTimer = null;

function collectPostDraft(){
  const g = id => document.getElementById(id);
  return {
    t: g("newTitle")?.value || "",
    sellerPhone: g("newSellerPhone")?.value.trim() || "",
    cat: g("newCat")?.value || "",
    sub: g("newSubcatField")?.hidden ? "" : (g("newSubcat")?.value || ""),
    area: g("newArea")?.value || "",
    price: g("newPrice") ? g("newPrice").value : "",
    cur: g("newCur")?.value || "",
    cond: g("newCond") ? g("newCond").value : "",
    negotiable: !!g("newNegotiable")?.checked,
    urgent: !!g("newUrgent")?.checked,
    safeMeet: !!g("newSafeMeet")?.checked,
    desc: g("newDesc")?.value || "",
    vehicle: g("newVehicleYear") ? {
      year: g("newVehicleYear").value, km: g("newVehicleKm").value,
      color: g("newVehicleColor").value, fuel: g("newVehicleFuel").value,
      transmission: g("newVehicleTransmission").value
    } : null,
    details: collectPostExtraDetails(g("newCat")?.value || "", g("newSubcat")?.value || "", g("newDesc")?.value || "", null),
    photos: Array.isArray(selectedPostPhotos) ? [...selectedPostPhotos] : []
  };
}

function draftHasContent(d){
  return !!(d && ((d.t && d.t.trim()) || (d.desc && d.desc.trim()) ||
    (d.price && String(d.price).trim()) || (d.photos && d.photos.length)));
}

function scheduleDraftSave(){
  if(editingListingId || !window.Drafts || !Drafts.enabled) return;
  clearTimeout(draftSaveTimer);
  draftSaveTimer = setTimeout(()=>{
    const d = collectPostDraft();
    if(draftHasContent(d)) Drafts.save(d);
  }, 700);
}

function maybeOfferDraftRestore(){
  const bar = document.getElementById("postDraftBar");
  if(!bar) return;
  bar.hidden = true;
  if(editingListingId || !window.Drafts || !Drafts.enabled) return;
  Drafts.peek().then(meta=>{
    if(!meta) return;
    const resume = document.getElementById("postDraftResume");
    const discard = document.getElementById("postDraftDiscard");
    const msg = document.getElementById("postDraftMsg");
    if(resume) resume.textContent = state.lang==="fr" ? "Reprendre" : "Resume";
    if(discard) discard.textContent = state.lang==="fr" ? "Supprimer" : "Discard";
    if(msg) msg.textContent = (state.lang==="fr"
      ? "Brouillon non publié — enregistré "
      : "Unpublished draft — saved ") + draftAgeText(meta.savedAt);
    bar.hidden = false;
  });
}

function draftAgeText(ts){
  const mins = Math.max(0, Math.round((Date.now() - (ts||0)) / 60000));
  if(mins < 1) return state.lang==="fr" ? "à l'instant" : "just now";
  if(mins < 60) return state.lang==="fr" ? `il y a ${mins} min` : `${mins} min ago`;
  const h = Math.round(mins/60);
  if(h < 24) return state.lang==="fr" ? `il y a ${h} h` : `${h}h ago`;
  const dys = Math.round(h/24);
  return state.lang==="fr" ? `il y a ${dys} j` : `${dys}d ago`;
}

async function restoreSavedDraft(){
  if(!window.Drafts) return;
  const revision = ++postPhotoRevision;
  const formRevision = postFormRevision;
  const authRevision = authProjectionRevision;
  const userId = state.user?.id;
  const current = ()=>revision === postPhotoRevision && formRevision === postFormRevision &&
    authRevision === authProjectionRevision && userId === state.user?.id;
  postPhotosPending = true;
  try {
    const d = await Drafts.load();
    if(!current() || !d) return;
    const photos = Array.isArray(d.photos) ? [...d.photos] : [];
    const files = await Promise.all(photos.map((url, i)=>Drafts.dataUrlToFile(url, `photo-${i+1}.jpg`)));
    if(!current()) return;
    if(files.some(file=>!file)) throw new Error("Draft photos could not be restored");
    fillPostForm(d);
    selectedPostPhotos = photos;
    selectedPostFiles = files;
    selectedPostThumbFiles = files.map(()=>null);
    selectedPostThumbnails = [];
    const bar = document.getElementById("postDraftBar");
    if(bar) bar.hidden = true;
    renderPhotoPreview();
    showToast(state.lang === "fr" ? "Brouillon restauré" : "Draft restored");
  } catch(error) {
    console.warn("[post] draft restore failed:", error);
    if(current()) showToast(state.lang === "fr" ? "Impossible de restaurer les photos. Réessayez." : "Could not restore draft photos. Please try again.");
  } finally {
    if(revision === postPhotoRevision) postPhotosPending = false;
  }
}

function dismissSavedDraft(){
  const bar = document.getElementById("postDraftBar");
  if(bar) bar.hidden = true;
  if(window.Drafts) Drafts.clear();
}

function clearPostDraft(){
  clearTimeout(draftSaveTimer);
  if(window.Drafts) Drafts.clear();
}

// Subcategories that are site services or paid options, not something a user posts.
const NOT_POSTABLE_SUBCATS = new Set(["loan","news","all-immo","dealer-account","verified-pro","top-service","paid-job-post"]);
const IMMO_NIGHTLY_SUBCATS = new Set(["vacation-rental","short-term-studio","short-term-apartment","short-term-villa","short-term-house","short-term-room","hotel-guesthouse"]);
const IMMO_MONTHLY_SUBCATS = new Set(["rent","rent-apartment","rent-house","rent-parking","roommates","commercial","offices"]);
const IMMO_NO_ROOMS = new Set(["sale-land","rent-parking","commercial","offices"]);

// What the price means, shared by the post form label and the price shown on listings.
function priceUnitFor(cat, sub, period){
  if(sub === "rental-concierge") return null;
  if(sub === "rental-tour") return ["pers.","person"];
  if(cat === "locvoit") return ["jour","day"];
  if(cat === "immo" && IMMO_NIGHTLY_SUBCATS.has(sub)) return ["nuit","night"];
  if(cat === "immo" && IMMO_MONTHLY_SUBCATS.has(sub)) return ["mois","month"];
  if(cat === "job") return ({hour:["heure","hour"], month:["mois","month"], year:["an","year"]})[period] || null;
  if(cat === "tourism") return ["pers.","person"];
  return null;
}
function postPriceLabel(cat, sub){
  const pick = (fr, en)=>state.lang === "fr" ? fr : en;
  if(sub === "rental-concierge") return pick("Tarif (à partir de)", "Rate (from)");
  if(sub === "rental-tour") return pick("Prix par personne", "Price per person");
  if(cat === "locvoit") return pick("Tarif par jour", "Daily rate");
  if(cat === "immo" && IMMO_NIGHTLY_SUBCATS.has(sub)) return pick("Prix par nuit", "Price per night");
  if(cat === "immo" && IMMO_MONTHLY_SUBCATS.has(sub)) return pick("Loyer par mois", "Monthly rent");
  if(cat === "job") return pick("Salaire", "Pay");
  if(cat === "tourism") return pick("Prix par personne", "Price per person");
  if(cat === "transport") return pick("Tarif par trajet", "Price per ride");
  if(cat === "billet") return pick("Prix du billet", "Ticket price");
  if(cat === "serv" || SERVICE_SUBCATS.has(sub) || (cat === "beauty" && sub !== "beauty-products")) return pick("Tarif (à partir de)", "Rate (from)");
  return t().price;
}

// Category details of the classic form. They use the Studio Pro templates and its details
// JSON ({tpl, v, own, f}), so the listing page shows them through proDetailsHTML().
function postExtraFieldSpec(cat, sub){
  if(typeof studioTpl !== "function" || SERVICE_SUBCATS.has(sub) || NOT_POSTABLE_SUBCATS.has(sub)) return null;
  const pick = (tplId, keys)=>{
    const tpl = studioTpl(tplId);
    return tpl ? {tpl:tplId, fields:keys.map(k=>tpl.item.find(f=>f.k === k)).filter(Boolean)} : null;
  };
  if(cat === "immo"){
    const spec = pick("immo", IMMO_NO_ROOMS.has(sub) ? ["surface"] : ["bedrooms","bathrooms","surface"]);
    if(spec) spec.furnished = !IMMO_NO_ROOMS.has(sub) && (IMMO_MONTHLY_SUBCATS.has(sub) || IMMO_NIGHTLY_SUBCATS.has(sub));
    return spec;
  }
  if(cat === "locvoit") return RENTAL_SERVICE_SUBS.has(sub) ? null : pick("location", ["week"]);
  if(cat === "job") return ["looking-work","cv"].includes(sub) ? null : pick("emploi", ["contract","period"]);
  if(cat === "pets" && ["dogs","cats","birds-fish","other-animals"].includes(sub)) return pick("animaux", ["breed","age","sex","vaccinated"]);
  if(cat === "bat" && ["boat-sale","jet-ski-sale"].includes(sub)) return pick("vehicles", ["length","engineHours"]);
  if(cat === "billet"){
    const spec = pick("events", ["date","time"]);
    if(spec) spec.required = ["date"];
    return spec;
  }
  return null;
}
function renderPostExtraFields(cat, sub){
  const section = document.getElementById("postExtraFields");
  if(!section) return;
  const spec = postExtraFieldSpec(cat, sub);
  const key = spec ? [state.lang, spec.tpl, spec.fields.map(f=>f.k).join(","), spec.furnished ? "furnished" : ""].join("|") : "";
  section.hidden = !spec;
  section.classList.toggle("show", !!spec);
  if(section.dataset.key === key) return; // same fields: keep what the seller typed
  section.dataset.key = key;
  const grid = section.querySelector(".vehicle-grid");
  if(!spec){ grid.innerHTML = ""; return; }
  section.querySelector("h3").textContent = tr(studioTpl(spec.tpl).l);
  grid.innerHTML = spec.fields.map(f=>{
    const id = "newExtra-" + f.k;
    const label = f.k === "period" ? (state.lang === "fr" ? "Salaire par" : "Pay per") : tr(f.l) + studioOptional(f);
    const req = spec.required?.includes(f.k) ? " required" : "";
    const control = f.t === "choice"
      ? `<select id="${id}" data-extra="${f.k}"${req}><option value="">—</option>${f.o.map(o=>`<option value="${esc(o[0])}">${esc(tr(o.slice(1, 3)))}</option>`).join("")}</select>`
      : `<input id="${id}" data-extra="${f.k}" type="${["num","money"].includes(f.t) ? "number" : f.t === "date" ? "date" : "text"}"${f.t === "money" ? ' min="0" step="0.01" inputmode="decimal"' : f.t === "num" ? ' min="0" inputmode="numeric"' : ""}${f.ph ? ` placeholder="${esc(tr(f.ph))}"` : ""}${req}>`;
    return `<div class="field"><label for="${id}">${esc(label)}</label>${control}</div>`;
  }).join("") + (spec.furnished ? `<label class="post-option"><input type="checkbox" id="newExtra-furnished"> ${state.lang === "fr" ? "Meublé" : "Furnished"}</label>` : "");
}
function fillPostExtraFields(l){
  const f = l?.details && typeof l.details.f === "object" && l.details.f ? l.details.f : {};
  document.querySelectorAll("#postExtraFields [data-extra]").forEach(el=>{ el.value = f[el.dataset.extra] ?? ""; });
  const furnished = document.getElementById("newExtra-furnished");
  if(furnished) furnished.checked = Array.isArray(f.features) && f.features.includes("furnished");
}
// previous = the listing's details before this edit: Studio Pro keys the form does not show are kept.
function collectPostExtraDetails(cat, sub, desc, previous){
  const spec = postExtraFieldSpec(cat, sub);
  const prev = previous && typeof previous === "object" && typeof studioTpl === "function" ? previous : null;
  if(!spec) return prev && studioTpl(prev.tpl)?.cat === cat ? {...prev, own:desc} : null;
  const f = prev?.tpl === spec.tpl && prev.f && typeof prev.f === "object" ? {...prev.f} : {};
  spec.fields.forEach(x=>{
    const v = (document.getElementById("newExtra-" + x.k)?.value || "").trim();
    if(!v) delete f[x.k];
    else f[x.k] = ["num","money"].includes(x.t) ? Math.max(0, Number(v) || 0) : v;
  });
  if(spec.furnished){
    const features = (Array.isArray(f.features) ? f.features : []).filter(x=>x !== "furnished");
    if(document.getElementById("newExtra-furnished")?.checked) features.push("furnished");
    if(features.length) f.features = features; else delete f.features;
  }
  if(cat === "locvoit") f.rentalType = sub || "";
  if(cat === "immo") f.deal = IMMO_NIGHTLY_SUBCATS.has(sub) ? "seasonal" : IMMO_MONTHLY_SUBCATS.has(sub) ? "rent" : "sale";
  return Object.keys(f).length ? {...(prev?.tpl === spec.tpl ? prev : {}), tpl:spec.tpl, v:1, autoDesc:false, own:desc, f} : null;
}


// Extra words for the category suggestion in the post form (French and English, folded).
const CATEGORY_HINTS = {
  "car-sale":"voiture voitures car cars auto sedan suv toyota honda hyundai kia nissan jeep ford bmw mercedes",
  "car-accessories":"accessoire accessoires accessories accessory jante jantes rims rim pneu pneus tyre tyres tire tires enjoliveur",
  "car-installations":"installation installations install installer audio sono sound system music musique stereo autoradio speaker speakers subwoofer caisson lumiere lumieres eclairage lights led tint teinte vitres camera recul alarme",
  "vehicle-import":"import importation imports importer export exports exporter importing exporting shipping container conteneur",
  "auto-parts":"piece pieces parts part moteur engine batterie battery frein brake",
  "mechanic":"mecanicien mecanique mechanic repair reparation garage vidange",
  "car-wash":"lavage wash detailing polish",
  "towing":"depannage depanneuse depanneur remorquage remorqueuse remorquer towing tow truck wrecker roadside breakdown panne plateau flatbed",
  "island-tour":"tour ile island visite sightseeing excursion decouverte discover plages beaches",
  "rental-car":"rent rental louer location hire",
  "rental-vip":"vip chauffeur driver tahoe limousine limo escalade suburban mariage wedding transfert transfer luxe luxury",
  "rental-concierge":"concierge conciergerie",
  "auto-body-repair":"carrosserie carrossier tolerie peinture bosse bosses debosselage rayure rayures body bodywork paint dent dents scratch scratches collision",
  "bicycle-sale":"velo velos bicycle bicycles bike bikes vtt bmx ebike",
  "scooter-sale":"scooter scooters",
  "motorbike-sale":"moto motos motorbike motorbikes motorcycle motorcycles",
  "phones":"iphone galaxy pixel telephone phone smartphone",
  "laptops":"laptop macbook ordinateur portable",
  "tv-audio":"tv television enceinte speaker hifi",
  "fridges-freezers":"frigo refrigerateur fridge freezer congelateur",
  "washers-dryers":"lave linge machine laver washer dryer",
  "air-conditioning":"clim climatiseur ac ventilateur fan",
  "sofas-armchairs":"canape sofa couch fauteuil",
  "beds-mattresses":"lit matelas bed mattress",
  "hairdresser":"coiffure coiffeur hair tresses braids",
  "nails":"ongles nails manucure",
  "cleaning":"menage nettoyage cleaning",
  "dogs":"chien chiens chiot chiots dog dogs puppy puppies",
  "cats":"chat chats chaton cat cats kitten",
  "boat-sale":"bateau bateaux boat boats voilier sailboat",
  "rent-apartment":"appartement apartment louer rent",
  "sale-house":"maison house villa vendre"
};
// Words that say nothing about the kind of item (condition, selling, small words): never matched.
const SUGGEST_IGNORE = new Set("neuf neuve new comme like tres very bon bonne good etat condition vend vends vendre vente sale sell selling for pour avec with sans without the les des une and est plus more autre autres other tout all disponible available prix price".split(" "));
function foldText(s){ return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
// Best category and subcategory for a title (and description): the most words in common with a
// subcategory's name and hint words. Only listing subcategories that can be posted are proposed.
function suggestPostCategory(title, desc){
  const words = new Set(foldText(title + " " + (desc || "").slice(0, 200)).split(" ").filter(w=>w.length > 2 && !SUGGEST_IGNORE.has(w)));
  if(!words.size) return null;
  let best = null;
  for(const c of CATS){
    if(["all","bonplan","autres"].includes(c.id)) continue;
    for(const item of (SUBCATS[c.id]?.groups || []).flatMap(g=>g.items)){
      if(NOT_POSTABLE_SUBCATS.has(item.id) || /(^|-)other(-|$)/.test(item.id)) continue;
      const vocab = new Set(foldText(item.fr + " " + item.en + " " + (CATEGORY_HINTS[item.id] || "")).split(" ").filter(w=>w.length > 2 && !SUGGEST_IGNORE.has(w)));
      let score = 0;
      words.forEach(w=>{ if(vocab.has(w)) score += 2; else if(w.length > 4 && [...vocab].some(v=>v.length > 4 && (v.startsWith(w.slice(0, 5)) || w.startsWith(v.slice(0, 5))))) score += 1; });
      if(score > (best?.score || 0)) best = {cat:c.id, sub:item.id, score};
    }
  }
  return best && best.score >= 2 ? best : null;
}
function renderPostCategorySuggestion(){
  const box = document.getElementById("postCatSuggest");
  if(!box) return;
  const cat = document.getElementById("newCat")?.value || "";
  const sub = document.getElementById("newSubcat")?.value || "";
  const s = suggestPostCategory(document.getElementById("newTitle")?.value, document.getElementById("newDesc")?.value);
  const show = s && (!cat || cat === "autres" || (cat === s.cat && !sub)) && !(cat === s.cat && sub === s.sub);
  box.hidden = !show;
  if(!show){ box.innerHTML = ""; return; }
  const c = CATS.find(x=>x.id === s.cat), item = SUBCATS[s.cat].groups.flatMap(g=>g.items).find(x=>x.id === s.sub);
  box.innerHTML = `<span>${state.lang === "fr" ? "Catégorie suggérée :" : "Suggested category:"} <b>${esc(c[state.lang])} › ${esc(item[state.lang])}</b></span>
    <button type="button" data-click="usePostCategorySuggestion" data-click-args='${dataArgs([s.cat, s.sub])}'>${state.lang === "fr" ? "Utiliser" : "Use it"}</button>`;
}
function usePostCategorySuggestion(cat, sub){
  document.getElementById("newCat").value = cat;
  buildPostSubcats();
  document.getElementById("newSubcat").value = sub;
  handlePostSubcatChange();
  renderPostCategorySuggestion();
  if(typeof checkPostComplete === "function" && document.getElementById("postMissing")?.children.length) checkPostComplete(true);
}

function buildPostSubcats(){
  const cat = document.getElementById("newCat").value;
  const field = document.getElementById("newSubcatField");
  const select = document.getElementById("newSubcat");
  const data = SUBCATS[cat];
  const keepSub = editingListingId != null ? L.find(x=>idKey(x.id) === idKey(editingListingId))?.sub || "" : "";
  field.hidden = !data;
  select.required = !!data;
  select.innerHTML = data ? `<option value="">${state.lang==="fr" ? "Choisissez une sous-catégorie" : "Choose a subcategory"}</option>` + data.groups.map(group=>`<optgroup label="${group[state.lang]}">
    ${group.items.filter(item=>!NOT_POSTABLE_SUBCATS.has(item.id) || item.id === keepSub).map(item=>{
      const locked = item.id === "dealer-inventory" && item.id !== keepSub && !hasActiveProSubscription(state.user);
      return `<option value="${item.id}"${locked ? " disabled" : ""}>${item[state.lang]}${locked ? " · Pro" : ""}</option>`;
    }).join("")}
  </optgroup>`).join("").replace(/<optgroup label="[^"]*">\s*<\/optgroup>/g, "") : "";
  buildPostAreas();
  applyPostFieldProfile();
}

function handlePostSubcatChange(){
  buildPostAreas();
  applyPostFieldProfile();
}

function setPostFieldVisibility(fieldId, visible, requiredControlId){
  const field = document.getElementById(fieldId);
  if(!field) return;
  field.hidden = !visible;
  field.querySelectorAll("input,select,textarea").forEach(control=>{
    control.disabled = !visible;
    control.required = visible && control.id === requiredControlId;
  });
}

function setPostOptionVisibility(optionId, controlId, visible){
  const option = document.getElementById(optionId);
  const control = document.getElementById(controlId);
  if(option) option.hidden = !visible;
  if(control) control.disabled = !visible;
}

// "Price on request" for listings whose price is optional (barber, hairdresser, services, jobs…):
// ticking it empties the price, so the listing shows "Price on Request".
function syncPriceRequest(allowed){
  const option = document.getElementById("postPriceRequestOption");
  const box = document.getElementById("newPriceRequest");
  const price = document.getElementById("newPrice");
  if(!option || !box || !price) return;
  option.hidden = !allowed;
  if(!allowed) box.checked = false;
  const text = option.querySelector("span");
  if(text) text.textContent = state.lang === "fr" ? "Prix sur demande" : "Price on request";
  if(box.checked) price.value = "";
  price.disabled = box.checked;
}
function applyPostFieldProfile(){
  const cat = document.getElementById("newCat")?.value || "";
  const sub = document.getElementById("newSubcatField")?.hidden ? "" : document.getElementById("newSubcat")?.value || "";
  const profile = postFieldProfile(cat, sub);
  refreshPostAreasForProfile(profile);
  setPostFieldVisibility("postPhotosField", profile.photos);
  setPostFieldVisibility("postPriceField", profile.price, profile.priceRequired === false ? null : "newPrice");
  syncPriceRequest(profile.price && profile.priceRequired === false);
  const optional = state.lang === "fr" ? " (facultatif)" : " (optional)";
  const photosLabel = document.querySelector("#postPhotosField > label");
  if(photosLabel) photosLabel.textContent = t().photosLabel + (profile.photosRequired ? "" : optional);
  const priceLabel = document.querySelector('label[for="newPrice"]');
  if(priceLabel) priceLabel.textContent = postPriceLabel(cat, sub) + (profile.priceRequired === false ? optional : "");
  setPostFieldVisibility("postCurrencyField", profile.price);
  setPostFieldVisibility("postConditionField", profile.condition, "newCond");
  setPostOptionVisibility("postNegotiableOption", "newNegotiable", profile.negotiable);
  setPostOptionVisibility("postUrgentOption", "newUrgent", profile.urgent);
  setPostOptionVisibility("postSafeMeetOption", "newSafeMeet", profile.safeMeet);
  document.getElementById("postOptionsField").hidden = !(profile.negotiable || profile.urgent || profile.safeMeet);
  toggleVehicleFields(cat, sub);
  renderPostExtraFields(cat, sub);

  const service = cat === "serv" || cat === "job" || SERVICE_SUBCATS.has(sub);
  document.getElementById("newTitle").placeholder = service
    ? (state.lang === "fr" ? "Ex: Plombier disponible à Marigot" : "Ex: Plumber available in Marigot")
    : t().titlePh;
  document.getElementById("newDesc").placeholder = service
    ? (state.lang === "fr" ? "Décrivez le service, vos disponibilités, votre expérience et la zone couverte." : "Describe the service, availability, experience, and area covered.")
    : t().descPh;
}

function refreshPostAreasForProfile(profile){
  const area = document.getElementById("newArea");
  if(!area) return;
  const current = area.value;
  area.innerHTML = postAreaOptions();
  const validValues = [...area.options].map(option=>option.value);
  if(validValues.includes(current)) area.value = current;
  syncPostSideFromArea();
}

function buildVehicleSelectors(){
  const fuel = document.getElementById("newVehicleFuel");
  const transmission = document.getElementById("newVehicleTransmission");
  if(fuel) fuel.innerHTML = vehicleFuelOptions().map(([id,label])=>`<option value="${id}">${label}</option>`).join("");
  if(transmission) transmission.innerHTML = vehicleTransmissionOptions().map(([id,label])=>`<option value="${id}">${label}</option>`).join("");
}

function toggleVehicleFields(cat, sub){
  const section = document.getElementById("vehicleFields");
  if(!section) return;
  const enabled = usesVehicleFields(cat, sub);
  section.hidden = !enabled;
  section.classList.toggle("show", enabled);
  section.querySelectorAll("input,select,textarea").forEach(el=>{
    const rental = cat === "locvoit";
    const hiddenForRental = rental && ["newVehicleKm","newVehicleColor"].includes(el.id);
    const field = el.closest(".field");
    if(field && ["newVehicleKm","newVehicleColor"].includes(el.id)) field.hidden = hiddenForRental;
    el.required = enabled && !rental && ["newVehicleYear","newVehicleKm","newVehicleColor"].includes(el.id);
    if(!enabled) el.value = "";
  });
}

function postAreaOptions(){
  return `<optgroup label="${t().frSide}">${AREAS.fr.map(a=>`<option value="${a}">${a}</option>`).join("")}</optgroup>
    <optgroup label="${t().nlSide}">${AREAS.nl.map(a=>`<option value="${a}">${a}</option>`).join("")}</optgroup>`;
}

function syncPostSideFromArea(){
  const area = document.getElementById("newArea")?.value || "";
  const side = document.getElementById("newSide");
  if(!side) return;
  if(AREAS.fr.includes(area)) side.value = "fr";
  else if(AREAS.nl.includes(area)) side.value = "nl";
  else side.value = "";
}

function buildPostAreas(){
  const area = document.getElementById("newArea");
  const current = area.value;
  area.innerHTML = postAreaOptions();
  const allAreas = [...AREAS.fr, ...AREAS.nl];
  if(current && allAreas.includes(current)){
    area.value = current;
  } else if(allAreas.includes(state.area)){
    area.value = state.area;
  } else {
    area.value = AREAS.fr[0];
  }
  syncPostSideFromArea();
}

function deliveryLabel(v){
  const labels = {
    pickup:t().pickupOnly,
    delivery:t().deliveryPossible,
    meetup:t().meetupPossible
  };
  return labels[v] || "";
}

function meetupLabel(v){
  const labels = {
    public:t().publicMeetup,
    seller:t().sellerPlace,
    buyer:t().buyerPlace
  };
  return labels[v] || "";
}

// 8 photos per listing, 20 with an active Pro plan (the database holds the same rule: supabase/pro-photo-limit.sql).
function postPhotoLimit(){ return hasActiveProSubscription(state.user) ? PRO_PHOTO_LIMIT : 8; }
async function handlePhotoUpload(e){
  const revision = ++postPhotoRevision;
  const formRevision = postFormRevision;
  const authRevision = authProjectionRevision;
  const userId = state.user?.id;
  const current = ()=>revision === postPhotoRevision && formRevision === postFormRevision &&
    authRevision === authProjectionRevision && userId === state.user?.id;
  postPhotosPending = true;
  const allowedTypes = new Set(["image/jpeg","image/png","image/webp"]);
  const all = [...e.target.files];
  const remaining = Math.max(0, postPhotoLimit() - selectedPostPhotos.length);
  const valid = all.filter(file=>allowedTypes.has(file.type) && file.size > 0 && file.size <= 5 * 1024 * 1024);
  const picked = valid.slice(0, remaining);
  if(valid.length > remaining) showToast(t().tooManyPhotos);
  if(valid.length !== all.length) showToast(state.lang === "fr" ? "Seules les images JPG, PNG ou WebP de 5 Mo maximum sont acceptées." : "Only JPG, PNG, or WebP images up to 5 MB are accepted.");
  e.target.value = "";
  if(!picked.length){ postPhotosPending = false; return; }
  selectedPostFiles = selectedPostPhotos.map((_,i)=>selectedPostFiles[i] || null);
  selectedPostThumbFiles = selectedPostPhotos.map((_,i)=>selectedPostThumbFiles[i] || null);
  selectedPostThumbnails = selectedPostPhotos.map((src,i)=>selectedPostThumbnails[i] || src);
  const preview = document.getElementById("photoPreview");
  // Compress/resize on-device before anything is stored or uploaded: keeps a
  // listing upload in the low-MB range instead of 30–90 MB from phone cameras.
  // Also generates a small ~480px thumbnail per photo (selectedPostThumbFiles)
  // so the listing grid never has to load the full-size file.
  preview.innerHTML = `<p style="padding:12px 4px;color:var(--mute);font-size:13px">${state.lang==="fr" ? "Optimisation des photos…" : "Optimizing photos…"}</p>`;
  let results = null;
  try {
    if(window.ImgUtils) results = await ImgUtils.compressMany(picked, { maxEdge:1600, quality:0.82 });
  } catch(err){ console.warn("[post] compression KO, envoi des originaux:", err); }
  if(!current()) return;
  if(results){
    // A photo the phone cannot read (still in Google Photos' cloud, or another format named .jpg)
    // came back empty: it showed as a broken "Photo 1" and later blocked publishing. Refuse it now.
    const unreadable = results.filter(r=>!r.dataUrl).length;
    results = results.filter(r=>r.dataUrl);
    if(unreadable) showToast(state.lang==="fr"
      ? `${unreadable} photo(s) illisible(s) n'ont pas été ajoutées. Choisissez une autre photo (si elle est dans Google Photos, téléchargez-la d'abord sur le téléphone).`
      : `${unreadable} photo(s) could not be read and were not added. Pick another photo (if it is in Google Photos, download it to the phone first).`);
    selectedPostThumbnails.push(...results.map(r=>r.dataUrl));
    selectedPostFiles.push(...results.map(r=>r.file));
    selectedPostThumbFiles.push(...results.map(r=>r.thumbFile));
    selectedPostPhotos.push(...results.map(r=>r.dataUrl));
  } else {
    const photos = await Promise.all(picked.map(file => new Promise(resolve=>{
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reader.onabort = () => resolve(null);
      reader.readAsDataURL(file);
    })));
    if(!current()) return;
    const addedFiles = picked.filter((file, i)=>photos[i]);
    selectedPostThumbnails.push(...photos.filter(Boolean));
    selectedPostFiles.push(...addedFiles);
    selectedPostThumbFiles.push(...addedFiles.map(()=>null));
    selectedPostPhotos.push(...photos.filter(Boolean));
  }
  postPhotosPending = false;
  renderPhotoPreview();
  scheduleDraftSave();
}

// Previews mix new uploads (data:/blob:) with stored listing photos, which the
// listing owner controls, so filter the scheme and escape before innerHTML.
function previewPhotoSrc(src){
  if(typeof src !== "string") return "";
  if(/^(data:image\/|blob:)/i.test(src)) return src;
  return safeUrl(src);
}

function renderPhotoPreview(){
  document.getElementById("photoPreview").innerHTML = selectedPostPhotos.map((src,i)=>`
    <figure>
      <img src="${esc(previewPhotoSrc(src))}" alt="Photo ${i+1}">
      <button type="button" class="photo-remove" data-click="removePostPhoto" data-click-args='${dataArgs([i])}' aria-label="${state.lang==="fr" ? "Supprimer la photo" : "Remove photo"} ${i+1}" ${postPhotosPending ? "disabled" : ""}>x</button>
      <button type="button" class="photo-cover" data-click="setPostCover" data-click-args='${dataArgs([i])}' aria-pressed="${i===0}" ${postPhotosPending ? "disabled" : ""}>${i===0 ? (state.lang==="fr" ? "Principale" : "Cover") : (state.lang==="fr" ? "Choisir en couverture" : "Set as cover")}</button>
    </figure>`).join("");
}

function setPostCover(index){
  if(postPhotosPending || !Number.isInteger(index) || index < 0 || index >= selectedPostPhotos.length) return;
  for(const items of [selectedPostPhotos, selectedPostThumbnails, selectedPostFiles, selectedPostThumbFiles]){
    while(items.length < selectedPostPhotos.length) items.push(null);
    items.unshift(items.splice(index, 1)[0]);
  }
  renderPhotoPreview();
  scheduleDraftSave();
}

function removePostPhoto(index){
  if(postPhotosPending || !Number.isInteger(index) || index < 0 || index >= selectedPostPhotos.length) return;
  selectedPostThumbnails.splice(index, 1);
  selectedPostPhotos.splice(index, 1);
  selectedPostFiles.splice(index, 1);
  selectedPostThumbFiles.splice(index, 1);
  renderPhotoPreview();
  scheduleDraftSave();
}

async function createListing(e){
  e.preventDefault();
  if(!state.user){ requireAccount("post"); return false; }
  const formRevision = postFormRevision;
  const authRevision = authProjectionRevision;
  const userId = state.user.id;
  const current = ()=>formRevision === postFormRevision && authRevision === authProjectionRevision && state.user?.id === userId;
  if(pendingPostSaves.has(formRevision)) return false;
  if(postPhotosPending){
    showToast(state.lang === "fr" ? "Veuillez patienter pendant la préparation des photos." : "Please wait while your photos are prepared.");
    return false;
  }
  const uploadIndexes = selectedPostPhotos.map((_,i)=>i).filter(i=>selectedPostFiles[i]);
  const photoFiles = uploadIndexes.map(i=>selectedPostFiles[i]);
  const thumbFiles = uploadIndexes.map(i=>selectedPostThumbFiles[i]);
  const editing = editingListingId ? (isAdminUser() ? findAdminListing(editingListingId) : L.find(item=>idKey(item.id)===idKey(editingListingId))) : null;
  if(editingListingId && (!editing || (!isOwnListing(editing) && !isAdminUser()))){
    showToast(state.lang==="fr" ? "Modification impossible." : "Could not edit this listing.");
    return false;
  }
  const listingLimit = listingLimitFor(state.user);
  if(!editing && Number.isFinite(listingLimit) && publicationUsageCountFor(state.user) >= listingLimit){
    showToast(publicationLimitMessage(listingLimit, true));
    closeModal("postModal");
    return false;
  }
  const cat = document.getElementById("newCat").value;
  const weekField = document.getElementById("newExtra-week");
  if(cat === "locvoit" && weekField?.value && (!/^\d+(?:[.,]\d{1,2})?$/.test(weekField.value) || Number(weekField.value.replace(",", ".")) <= 0)){
    showToast(state.lang === "fr" ? "Saisissez un tarif hebdomadaire valide." : "Enter a valid weekly rate.");
    weekField.focus(); return false;
  }

  const sub = document.getElementById("newSubcatField").hidden ? "" : document.getElementById("newSubcat").value;
  const profile = postFieldProfile(cat, sub);
  if(!checkPostComplete()) return false;
  if(sub === "dealer-inventory" && editing?.sub !== sub && !hasActiveProSubscription(state.user)){
    showToast(state.lang === "fr" ? "Le showroom concessionnaires est réservé aux comptes Pro." : "The dealer showroom is for Pro accounts.");
    return false;
  }
  const cur = profile.price ? document.getElementById("newCur").value : (state.cur || "usd");
  const price = profile.price ? (parseFloat(document.getElementById("newPrice").value) || 0) : 0;
  const area = document.getElementById("newArea").value;
  const side = AREAS.nl.includes(area) ? "nl" : "fr";
  const vehicle = profile.vehicle ? {
    year:document.getElementById("newVehicleYear").value.trim(),
    km:document.getElementById("newVehicleKm").value.trim(),
    color:document.getElementById("newVehicleColor").value.trim(),
    fuel:document.getElementById("newVehicleFuel").value,
    transmission:document.getElementById("newVehicleTransmission").value,
    body:"",
    mechanical:"",
    docs:""
  } : null;
  const listing = {
    ...(editing || {}),
    id:editing ? editing.id : Date.now(),
    createdAt:editing?.createdAt || new Date().toISOString(),
    ownerId:editing?.ownerId || state.user.id,
    sellerId:editing?.sellerId || (state.user.provider === "supabase" ? state.user.id : undefined),
    sellerName:editing?.sellerName || state.user.name,
    sellerPhone:document.getElementById("newSellerPhone").value.trim(),
    t:document.getElementById("newTitle").value.trim(),
    cat, side, area,
    sub,
    cond:profile.condition ? document.getElementById("newCond").value : "",
    cur, price,
    eur:cur==="eur" ? price : Math.round(price * .92),
    usd:cur==="usd" ? price : Math.round(price * 1.08),
    delivery:null,
    meetup:null,
    negotiable:profile.negotiable && document.getElementById("newNegotiable").checked,
    safeMeet:profile.safeMeet && document.getElementById("newSafeMeet").checked,
    noPrice:!profile.price,
    salary:cat === "job" && !(price > 0),
    wanted:!!document.getElementById("postKindWanted")?.checked,
    ph:0, pics:profile.photos ? selectedPostPhotos.length : 0,
    photos:profile.photos ? [...selectedPostPhotos] : [],
    thumbPhotos:profile.photos ? [...selectedPostThumbnails] : [],
    desc:document.getElementById("newDesc").value.trim(),
    vehicle,
    pro:editing?.pro ?? hasActiveProSubscription(state.user),
    urgent:profile.urgent && document.getElementById("newUrgent").checked,
    feat:editing?.feat ?? true
  };
  listing.details = collectPostExtraDetails(cat, sub, listing.desc, editing?.details);
  if(!listing.details) delete listing.details;
  else if(window.proDetailsText){
    // The native Browse screens show the description, not the details table.
    const extra = proDetailsText(listing);
    if(extra) listing.desc = [listing.details.own, extra].filter(Boolean).join("\n\n");
  }

  // A real account must receive a confirmed backend write. On failure,
  // preserve the form and draft rather than pretending a local copy is live.
  let published = null;
  let photoUploadFailed = false;
  if(state.user?.provider === "supabase"){
    const submitBtn = e.target.querySelector("button[type=submit]");
    if(submitBtn){ submitBtn.disabled = true; }
    pendingPostSaves.add(formRevision);
    try {
      if(!(window.SB && SB.enabled())) throw new Error("Backend unavailable");
      const uploaded = profile.photos && photoFiles.length
        ? await SB.uploadPhotos(photoFiles, thumbFiles)
        : { full: [], thumbs: [] };
      if(!current()) return false;
      if(profile.photos && photoFiles.length && uploaded.full.length !== photoFiles.length){
        photoUploadFailed = true;
        throw new Error("Not all listing photos were uploaded");
      }
      uploadIndexes.forEach((photoIndex, uploadIndex)=>{
        listing.photos[photoIndex] = uploaded.full[uploadIndex];
        listing.thumbPhotos[photoIndex] = uploaded.thumbs[uploadIndex] || uploaded.full[uploadIndex];
      });
      published = editing ? await SB.updateListing(listing) : await SB.insertListing(listing);
    } catch(err){ console.warn("[post] Supabase save failed:", err); }
    finally {
      pendingPostSaves.delete(formRevision);
      if(submitBtn && formRevision === postFormRevision) submitBtn.disabled = false;
    }
    if(!current()) return false;
    if(!published){
      showToast(photoUploadFailed
        ? (state.lang==="fr" ? "Une photo n'a pas pu être envoyée. Retirez-la (X) ou remplacez-la, puis publiez à nouveau ; votre formulaire est conservé."
                             : "A photo could not be sent. Remove it (X) or replace it, then publish again; your form has been kept.")
        : (state.lang==="fr" ? "Enregistrement non confirmé. Vérifiez votre connexion et réessayez ; votre formulaire est conservé."
                             : "Save not confirmed. Check your connection and try again; your form has been kept."));
      return false;
    }
  }

  const finalListing = published || listing;
  if(editing){
    const lIndex = L.findIndex(item=>idKey(item.id)===idKey(editing.id));
    if(lIndex >= 0) L[lIndex] = finalListing;
    if(isAdminUser() && adminListingRecords){
      const adminIndex = adminListingRecords.findIndex(item=>idKey(item.id)===idKey(editing.id));
      if(adminIndex >= 0) adminListingRecords[adminIndex] = finalListing;
      syncAdminPublicListing(finalListing);
    }
    const uIndex = userListings.findIndex(item=>idKey(item.id)===idKey(editing.id));
    if(uIndex >= 0) userListings[uIndex] = finalListing;
    else if(!published) userListings.unshift(finalListing);
    persistState();
  } else {
    // Keep own-listings counts in sync after a confirmed publish (or a
    // deliberate local demo write).
    userListings.unshift(finalListing);
    L.unshift(finalListing);
    persistState();
  }
  e.target.reset();
  selectedPostPhotos = [];
  selectedPostFiles = [];
  selectedPostThumbFiles = [];
  editingListingId = null;
  clearPostDraft();
  setPostModalMode(false);
  document.getElementById("photoPreview").innerHTML = "";
  closeModal("postModal");
  await applyAutomaticIncludedBoosts({silent:!hasActiveProSubscription(state.user)});
  if(!current()) return false;
  render();
  showToast(editing ? (state.lang==="fr" ? "Annonce modifiée" : "Listing updated") : t().listingPublished);
  const reviewRequested = !editing && window.BstReview ? await window.BstReview.success() : false;
  if(!current()) return false;
  // Natural transition point in the packaged app: a brand-new listing was
  // just created. Fire a throttled AdMob interstitial (native-admob.js
  // enforces cooldown, session cap, first-delay). No-op on the web.
  if(!editing && !reviewRequested && typeof window.__BST_ADMOB_INTERSTITIAL__ === "function"){
    try { window.__BST_ADMOB_INTERSTITIAL__(); } catch(e) {}
  }
  // Android app: back to the native Discover feed with the new post, like the iPhone app (no listing pop-up).
  if(!editing && window.Capacitor?.getPlatform?.() === "android"){
    try {
      const layout = window.Capacitor.Plugins?.SXMLayout || window.Capacitor.registerPlugin("SXMLayout");
      Promise.resolve(layout.showFeed()).catch(()=>{}); // builds before 1.0.23 lack it: the post form simply closes
    } catch(e) {}
    return false;
  }
  setTimeout(()=>{ if(current()) openListing(finalListing.id); }, 250);
  return false;
}

/* ---------------- BUILDERS ---------------- */
// On a phone the categories sit together in one square panel, five tiles
// to a row, so all of them show at once. A tile there is about 60px wide,
// so it carries a short name; a soft hyphen (\u00AD) marks where a long
// word may break onto a second line. The full name stays the button's label.
const CAT_SHORT = {
  all:{fr:"Tout",en:"All"}, voit:{fr:"Véhi\u00ADcules",en:"Vehicles"}, immo:{fr:"Immo\u00ADbilier",en:"Property"},
  elec:{fr:"Électro\u00ADnique",en:"Elec\u00ADtronics"}, meub:{fr:"Maison",en:"Home"}, mode:{fr:"Mode",en:"Fashion"},
  job:{fr:"Emploi",en:"Jobs"}, serv:{fr:"Services",en:"Services"}, pets:{fr:"Animaux",en:"Pets"},
  bat:{fr:"Bateaux",en:"Boats"}, gaming:{fr:"Jeux vidéo",en:"Gaming"}, beauty:{fr:"Beauté",en:"Beauty"},
  scoot:{fr:"Motos & vélos",en:"Motorbikes"}, locvoit:{fr:"Location auto",en:"Car rental"}, menag:{fr:"Électro\u00ADménager",en:"House\u00ADhold"},
  dining:{fr:"Restaurants & bars",en:"Restaurants"}, tourism:{fr:"Excursions",en:"Tours"}, transport:{fr:"Taxis",en:"Taxis"},
  food:{fr:"Alimen\u00ADtation",en:"Food"}, lois:{fr:"Loisirs",en:"Leisure"}, billet:{fr:"Billet\u00ADterie",en:"Tickets"},
  pro:{fr:"Matériel pro",en:"Business gear"}, autres:{fr:"Plus",en:"More"}
};
const catPhoneLayout = window.matchMedia("(max-width:620px)");

function buildCats(){
  const visibleCats = CATS.filter(c=>c.id === "all" || !adminCategoryStatus[c.id]?.hidden);
  document.getElementById("catrail").innerHTML = visibleCats.map(c=>
    `<button type="button" class="cat" aria-pressed="${c.id===state.cat}" aria-label="${esc(c[state.lang])}" data-click="setCat" data-click-args='${dataArgs([c.id, "__THIS__"])}'>
      <img src="${esc(G[c.id].img.replace(UNSPLASH_DETAIL_WIDTH, "$1120"))}" alt="" loading="lazy">
      <span class="cat-name">${c[state.lang]}</span>
      <span class="cat-short" aria-hidden="true">${(CAT_SHORT[c.id] || c)[state.lang]}</span>
    </button>`
  ).join("");
  renderSubcats();
}

function renderSubcats(){
  const panel = document.getElementById("subcatPanel");
  const groups = document.getElementById("subcatGroups");
  const data = SUBCATS[state.cat];
  if(!data){
    panel.classList.remove("show");
    groups.innerHTML = "";
    return;
  }
  panel.classList.add("show");
  document.getElementById("subcatTitle").textContent = data[state.lang];
  document.querySelector(".subcat-head span").innerHTML =
    `${t().subcatHint} <button type="button" class="subcat-reset" data-click="setSubcat" data-click-args='${dataArgs(['', "__THIS__"])}'>${state.lang==="fr"?"Tout afficher":"Show all"}</button>`;
  groups.innerHTML = data.groups.map(group=>`
    <div class="subcat-group">
      <strong>${group[state.lang]}</strong>
      <div class="subcat-links">
        ${group.items.map(item=>`<button type="button" class="subcat-chip" aria-pressed="${state.subcat===item.id}" data-click="setSubcat" data-click-args='${dataArgs([item.id, "__THIS__"])}'>${item[state.lang]}</button>`).join("")}
      </div>
    </div>`).join("");
}
function buildFilters(){
  const visibleCats = CATS.filter(c=>c.id === "all" || !adminCategoryStatus[c.id]?.hidden);
  document.getElementById("filterCat").innerHTML = visibleCats.map(c=>
    `<option value="${c.id}" ${state.cat===c.id?"selected":""}>${c[state.lang]}</option>`).join("");
  const subcatData = SUBCATS[state.cat];
  const subcatGroup = document.getElementById("filterSubcatGroup");
  subcatGroup.hidden = !subcatData;
  document.getElementById("filterSubcat").innerHTML = subcatData ? `
    <option value="">${t().allSubcategories}</option>
    ${subcatData.groups.map(group=>`<optgroup label="${group[state.lang]}">
      ${group.items.map(item=>`<option value="${item.id}" ${state.subcat===item.id?"selected":""}>${item[state.lang]}</option>`).join("")}
    </optgroup>`).join("")}` : "";
  const side = state.sides.size === 1 ? [...state.sides][0] : "";
  document.querySelectorAll("[data-island-side]").forEach(button=>{
    button.setAttribute("aria-pressed", String(button.dataset.islandSide === side));
  });
  const areas = document.getElementById("filterArea");
  areas.innerHTML = `<option value="">${state.lang === "fr" ? "Tous les quartiers" : "All neighborhoods"}</option>` +
    Object.entries(AREAS).filter(([key])=>!side || key === side).map(([key, towns])=>
      `<optgroup label="${key === "fr" ? t().frSide : t().nlSide}">${towns.map(town=>`<option>${esc(town)}</option>`).join("")}</optgroup>`).join("");
  areas.value = state.area;
  const searchArea = document.getElementById("area");
  searchArea.innerHTML = areas.innerHTML;
  searchArea.options[0].textContent = side ? (side === "fr" ? "Saint-Martin" : "Sint Maarten") : t().allIsland;
  searchArea.value = state.area;
}
function buildSort(){
  const opts = [["recent",t().sort_recent],["pxup",t().sort_pxup],["pxdn",t().sort_pxdn],["near",t().sort_near]];
  document.getElementById("sort").innerHTML = opts.map(([v,lbl])=>
    `<option value="${v}" ${v===state.sort?"selected":""}>${t().sortBy}: ${lbl}</option>`
  ).join("");
}
function toggleSet(setName, val, on){
  on ? state[setName].add(val) : state[setName].delete(val);
  render();
}

document.addEventListener("keydown", e=>{
  if(e.key === "Escape"){
    document.querySelectorAll(".modal.open").forEach(m=>closeModal(m.id));
    toggleFilters(false);
  }
});

document.querySelectorAll(".modal").forEach(modal=>{
  modal.addEventListener("click", e=>{
    if(e.target === modal){
      if(modal.id === "paymentModal") cancelPaymentFlow();
      else closeModal(modal.id);
    }
  });
});

let adminAutoOpenDone = false;

function wantsAdminFromUrl(){
  const params = new URLSearchParams(window.location.search || "");
  if(params.has("listing")) return false;
  return params.has("admin") || location.hash === "#admin" || /^\/admin\/?$/.test(location.pathname);
}

function openAdminFromUrl(){
  if(!wantsAdminFromUrl() || adminAutoOpenDone) return;
  adminAutoOpenDone = true;
  setTimeout(()=>openAdmin(), 250);
}

// Au demarrage, L ne contient que les annonces d'exemple : un lien partage vers
// une vraie annonce ne peut s'ouvrir qu'une fois la base chargee (voir hydrate).
function willLoadListingsFromBackend(){
  return !!(window.SB && SB.enabled() && !new URLSearchParams(location.search || "").has("local"));
}

// dataLoaded tells whether the listings on the page are the final ones: only
// then can a missing listing be reported as gone.
let urlListingOpened = false;
// Sellers' logos and websites arrive just after the listings; never wait long for them.
function afterSellerExtras(open){
  Promise.race([window.SB?.sellerExtras, new Promise(done=>setTimeout(done, 2000))]).then(()=>setTimeout(open, 120));
}
function openListingFromUrl(dataLoaded = false){
  const id = new URLSearchParams(window.location.search).get("listing");
  if(!id){
    const businessId = new URLSearchParams(location.search).get("business");
    if(businessId && dataLoaded) afterSellerExtras(()=>openBusinessPage(businessId,false));
    const agencies = new URLSearchParams(location.search).get("agencies");
    if(agencies && dataLoaded && typeof openAgencyDirectory === "function") setTimeout(()=>openAgencyDirectory(agencies,false),120);
    return;
  }
  const exists = L.some(l=>idKey(l.id)===idKey(id));
  if(exists){
    urlListingOpened = true;
    afterSellerExtras(()=>openListing(id, false));
  } else if(dataLoaded){
    clearListingFromUrl();
    showToast(state.lang==="fr" ? "Cette annonce n'est plus disponible." : "This listing is no longer available.");
  }
}

Object.assign(window, {
  confirmDemoPayment,
  startPaypalSubscription,
  openAdmin,
  openPricingInfo,
  openListingFromAdmin,
  renderAdmin,
  toggleFeaturedAdmin,
  markListingStatusAdmin,
  removeListingAdmin,
  resolveReportAdmin,
  toggleBanUser,
  toggleAdminRole,
  toggleCategoryAdmin
});
window.__bstState = state;

const receivedMessageIds = new Set();
let authProjectionRevision = 0;
let authIdentityRevision = 0;
function clearAccountMessaging(){
  window.AdminConsole?.clear();
  closeModal("adminModal");
  adminProfiles = []; adminListingRecords = null; adminReports = []; adminBanned = []; adminAdCampaigns = [];
  adminDailyCounts = []; adminSiteStats = {days:[],errors:[]};
  window.adminDataLoadFailed = false;
  authProjectionRevision++;
  authIdentityRevision++;
  window.SearchAlerts?.clear();
  blockedUsers = [];
  inboxConvs = [];
  activeConvKey = null;
  inboxDrafts.clear();
  const composer = document.getElementById("msgrInput");
  if(composer) composer.value = "";
  inboxSearchTerm = "";
  Object.keys(chatThreads).forEach(key=>delete chatThreads[key]);
  receivedMessageIds.clear();
  notifications = [];
  dismissedNotificationIds = new Set();
  setUnreadMessageCount(0);
  closeModal("messagesModal");
  const log = document.getElementById("msgrLog");
  if(log) log.textContent = "";
  renderInboxRail();
  closeNotifPanel();
}

async function handleIncomingMessage(message){
  if(!message || !state.user || message.recipient_id !== state.user.id || isBlockedUser(message.sender_id)) return;
  // The iPhone app draws Messages natively: tell it to reload now (older builds reject, ignored).
  if(window.SXM?.shell().nativeWorkflows) SXM.plugin().messageArrived?.({name:String(message.sender_name || "")})?.catch(()=>{});
  const userId = state.user.id;
  const m = {...message};
  const convKey = (m.listing_id || "0") + ":" + m.sender_id;
  let conv = inboxConvs.find(c=>c.key === convKey);
  const seenKey = userId + ":" + m.id;
  if(m.id && (receivedMessageIds.has(seenKey) || conv?.messages.some(row=>row.id === m.id))) return;
  if(m.id){
    receivedMessageIds.add(seenKey);
    if(receivedMessageIds.size > 1000) receivedMessageIds.delete(receivedMessageIds.values().next().value);
  }
  const l = L.find(x=>String(x.id) === String(m.listing_id));
  const id = l ? l.id : m.listing_id;
  const fromName = m.sender_name || (l ? sellerName(l) : (state.lang === "fr" ? "un utilisateur" : "a user"));
  const messagesOpen = !!document.querySelector("#messagesModal.open");
  const showing = activeConvKey === convKey && messagesOpen;
  // The buyer may be looking at this seller's chat inside the listing itself.
  const chat = l?.sellerId === m.sender_id ? document.getElementById("chatLog-" + id) : null;
  const box = !messagesOpen && chat?.closest(".modal.open") ? chat.getBoundingClientRect() : null;
  // A background tab is not being read: leave the message unread and notify.
  const alreadyReading = !document.hidden && (showing || !!box && box.top < innerHeight && box.bottom > 0);
  const thread = chatThreads[id];
  // A listing owner may have several buyers: do not mix their detail threads.
  if(thread && l?.sellerId === m.sender_id && !thread.messages.some(row=>row.mid === m.id)){
    const bubble = sbMsgToBubble(m);
    thread.messages.push(bubble);
    thread.updated = state.lang === "fr" ? "maintenant" : "now";
    const log = document.getElementById("chatLog-" + id);
    if(log){
      log.insertAdjacentHTML("beforeend", bubbleRowHTML(bubble, thread.seller || fromName));
      scrollChatToBottom(id);
    }
  }
  if(!conv){
    conv = {key:convKey, listingId:m.listing_id, otherId:m.sender_id, who:fromName,
      title:l ? titleFor(l) : (state.lang==="fr" ? "Annonce" : "Listing"), messages:[], unread:0, real:true};
    inboxConvs.unshift(conv);
  }
  conv.messages.push(m);
  conv.preview = m.body;
  conv.at = m.created_at;
  if(!m.read){
    conv.unread = (conv.unread || 0) + 1;
    setUnreadMessageCount(unreadMessageCount + 1);
  }
  inboxConvs = [conv, ...inboxConvs.filter(c=>c !== conv)]; // newest conversation first
  if(showing) renderInboxLog(conv);
  if(document.querySelector("#messagesModal.open")) renderInboxRail();
  if(alreadyReading && !m.read && window.SB && SB.markMessageRead){
    let saved = false;
    try{ saved = await SB.markMessageRead(m.id); }catch(e){}
    if(saved && state.user?.id === userId){
      m.read = true;
      conv.unread = Math.max(0, conv.unread - 1);
      setUnreadMessageCount(Math.max(0, unreadMessageCount - 1));
      if(document.querySelector("#messagesModal.open")) renderInboxRail();
    }
  }
  if(!alreadyReading && state.user?.id === userId){
    pushNotification({kind:"message", title:(state.lang === "fr" ? "Nouveau message de " : "New message from ") + fromName,
      text:m.body, at:m.created_at, listingId:id, convKey});
    const preview = m.body.length > 90 ? m.body.slice(0, 90) + "…" : m.body;
    showToast((state.lang === "fr" ? "Nouveau message de " : "New message from ") + fromName + "\n" + preview,
      ()=>openConversation(convKey));
  }
}

// Live events are lost while the page is in the background or offline: reload on return.
function catchUpMessages(){
  if(!state.user || document.hidden) return;
  if(document.querySelector("#messagesModal.open")) loadInbox();
  else refreshMessageBadge();
}

// One live channel per signed-in account, joined with that account's token. Visitors open none.
let liveInboxUser = null, stopLiveInbox = null;
function watchInbox(userId){
  if(userId === liveInboxUser) return;
  stopLiveInbox?.();
  liveInboxUser = userId;
  stopLiveInbox = userId ? SB.subscribeInbox(handleIncomingMessage, catchUpMessages) : null;
}

/* ---------------- INIT ---------------- */
loadLocalState(); syncAdFree(); setupPasswordVisibilityControls(); applyLocalAdminTestMode(); restoreListingsIfNeeded(); applyAutomaticIncludedBoosts({silent:true}); buildCats(); buildFilters(); buildSort(); setLang(state.lang, false); setCurrency(state.cur); render(); openListingFromUrl(!willLoadListingsFromBackend()); openAdminFromUrl(); handleListingRenewalActionFromUrl(); handleUnsubscribeFromUrl(); if(new URLSearchParams(location.search).get("reset") === "1") setTimeout(openPasswordReset, 250);

handlePaymentReturnFromUrl();

/* Supabase : si configuré, remplace les annonces de démo par celles de la base. */
if (willLoadListingsFromBackend()) {
  if(location.hostname !== "localhost" && location.hostname !== "127.0.0.1") loadSupabasePublicSettings();

  SB.hydrate().then(function (ok) {
    if (ok) console.info("[Supabase] annonces chargées depuis la base.");
    if (ok && !urlListingOpened) openListingFromUrl(true);
    return applyAutomaticIncludedBoosts({silent:true}).then(function(count){ if(count) render(); return ok; });
  });

  /* Session : restaure l'utilisateur au chargement et suit connexion/déconnexion.
     Le setTimeout évite le deadlock connu de supabase-js quand on rappelle
     le client depuis l'intérieur du callback onAuthStateChange. */
  SB.onAuthChange(function (user) {
    setTimeout(function () {
      watchInbox(user ? user.id : null);
      if (user) {
        applySupabaseUser(user).then(function (applied) {
          if(!applied) return;
          // A successful session must dismiss the login window even when
          // this auth event wins the race with the form's sign-in promise.
          if(document.getElementById("accountModal")?.classList.contains("open") &&
             sessionStorage.getItem("bst-auth-intent") !== "pro"){
            completeAuth();
            showToast(t().loginToast);
          }
          applyAutomaticIncludedBoosts({silent:true}).then(function(){ render(); });
          if(window.SXM) SXM.sync();
          refreshMessageBadge();
          refreshBackendNotifications();
          if(window.Push && Push.syncEndpoint) Push.syncEndpoint();
          refreshPushControl();
          handleListingRenewalActionFromUrl();
          continuePendingProGoogle();
          continueSelectedProPlan();
          openAdminFromUrl();
          var pm = document.getElementById("profileModal");
          if (pm && pm.classList.contains("open") && typeof renderProfile === "function") renderProfile();
        });
      } else if (state.user && state.user.provider === "supabase") {
        clearAccountMessaging();
        state.user = null;
        setUnreadMessageCount(0);
        persistState();
        applyAutomaticIncludedBoosts({silent:true}).then(()=>render());
      }
    }, 0);
  });

  document.addEventListener("visibilitychange", catchUpMessages);
}
