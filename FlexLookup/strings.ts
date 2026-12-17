const strings = {
    Empty: ["---", "---"],
    LookFor: ["Look for {0}", "Rechercher {0}"],
    SelectOrSearch: ["Select or search options", "Sélectionner ou rechercher des options"],
    Search: ["Search", "Rechercher"],
    SearchLabel: ["Search records for {0}, Lookup field", "Rechercher des enregistrements pour {0}, champ de recherche"],
    LookupLabel: ["{0}, Lookup", "{0}, Recherche"],
    MultiLabel: ["{0}, Multiple Selection Lookup", "{0}, Recherche à sélection multiple"],
    EnterData: ["Select to enter data", "Sélectionnez pour entrer des données"],
    TypeToSearch: ["Type to search or press Enter to browse", "Tapez pour rechercher ou appuyez sur Entrée pour parcourir"],
    Loading: ["Loading...", "Chargement..."],
    NoRecords: ["No records found.", "Aucun enregistrement trouvé."],
    NoRecordsCreate: ["No records found. Create a new record.", "Aucun enregistrement trouvé. Créez un enregistrement."],
    Found: ["{0} items found.", "{0} éléments trouvés."],
    FoundMore: [
        "{0} items found. More items may load when bottom of list is reached.",
        "{0} éléments trouvés. D’autres éléments peuvent se charger au bas de la liste.",
    ],
    Refine: [
        "Too many records match. Type more characters to narrow the search.",
        "Trop d’enregistrements correspondent. Tapez d’autres caractères pour affiner la recherche.",
    ],
    SearchError: ["Records couldn't be loaded. Try again.", "Impossible de charger les enregistrements. Réessayez."],
    MoreError: ["Couldn't load more records. Select More... to try again.", "Impossible de charger plus d’enregistrements. Sélectionnez Plus... pour réessayer."],
    New: ["New", "Nouveau"],
    Added: ["{0} added", "{0} ajouté"],
    Removed: ["Removed {0} record", "Enregistrement {0} retiré"],
    Delete: ["Delete {0}", "Supprimer {0}"],
    Expand: ["Expand selected records +{0}", "Développer les enregistrements sélectionnés +{0}"],
    Collapse: ["Collapse selected records", "Réduire les enregistrements sélectionnés"],
    MoreDetails: ["More details for record: {0}", "Plus de détails sur l’enregistrement : {0}"],
    DetailsHint: [
        "Press the left or right arrow keys to toggle additional details",
        "Appuyez sur la touche de direction gauche ou droite pour afficher ou masquer les détails supplémentaires",
    ],
    Results: ["Lookup results", "Résultats de la recherche"],
    RecentResults: ["Lookup recently used results", "Résultats de la recherche récemment utilisés"],
    RecentHead: ["Recent {0}", "Récents : {0}"],
    RecentRecords: ["Recent records", "Enregistrements récents"],
    AllRecords: ["All records", "Tous les enregistrements"],
    ResultsFor: ["{0} Lookup results", "Résultats de la recherche {0}"],
    Readonly: ["{0}, Readonly", "{0}, Lecture seule"],
    Required: ["{0}, Required", "{0}, Obligatoire"],
    Selected: ["{0} of {1} selected", "{0} sur {1} sélectionnés"],
    SelectedOne: ["{0} of {1} selected", "{0} sur {1} sélectionné"],
    SelectedCount: ["{0} selected", "{0} sélectionnés"],
    PartAdded: ["{0} of {1} added.", "{0} sur {1} ajoutés."],
    PartAddedOne: ["{0} of {1} added.", "{0} sur {1} ajouté."],
    Clear: ["Clear selection", "Effacer la sélection"],
    None: ["None", "Aucun"],
    More: ["More...", "Plus..."],
    SelectFirst: ["Select {0} first.", "Sélectionnez d’abord {0}."],
    SaveFirst: ["Save the record first.", "Enregistrez d’abord l’enregistrement."],
    LoadError: ["Records couldn't be loaded.", "Impossible de charger les enregistrements."],
    Retry: ["Try again", "Réessayer"],
    Dismiss: ["Dismiss", "Fermer"],
    NoName: ["(No name)", "(Sans nom)"],
    BadBinding: [
        "Bind Lookup 1 to Lookup 20 in order, to different lookup columns of the same table.",
        "Liez Lookup 1 à Lookup 20 dans l’ordre, à des colonnes de recherche différentes de la même table.",
    ],
    BadSettings: [
        "A FlexLookup setting is not valid. Check the view, FetchXML, column and filter settings.",
        "Un paramètre FlexLookup n’est pas valide. Vérifiez les paramètres de vue, de FetchXML, de colonnes et de filtre.",
    ],
    Problem: ["{0}: {1}", "{0} : {1}"],
    NotBound: ["no column is bound.", "aucune colonne n’est liée."],
    Gap: [
        "no column is bound, but Lookup {0} has one. Bind Lookup 1 to Lookup 20 in order, without skipping any.",
        "aucune colonne n’est liée, alors que Lookup {0} en a une. Liez Lookup 1 à Lookup 20 dans l’ordre, sans en sauter.",
    ],
    SameColumn: [
        "the column {0} is already bound to Lookup {1}. Bind each Lookup to a different column.",
        "la colonne {0} est déjà liée à Lookup {1}. Liez chaque Lookup à une colonne différente.",
    ],
    ManyTables: [
        "the column {0} can point to more than one table, like a customer or regarding column. Bind a lookup to one table.",
        "la colonne {0} peut pointer vers plusieurs tables, comme une colonne client ou concernant. Liez une recherche vers une seule table.",
    ],
    NoTable: ["the table this column points to couldn't be read.", "impossible de lire la table vers laquelle pointe cette colonne."],
    OtherTable: [
        "the column {0} points to {1}, but Lookup 1 points to {2}. All these columns must point to the same table.",
        "la colonne {0} pointe vers {1}, mais Lookup 1 pointe vers {2}. Toutes ces colonnes doivent pointer vers la même table.",
    ],
    NoPrimary: [
        "the table {0} has no primary name column, so it can't be used.",
        "la table {0} n’a pas de colonne de nom principal et ne peut donc pas être utilisée.",
    ],
    TooMany: ["too many columns ({0}). List {1} at most.", "trop de colonnes ({0}). Indiquez-en {1} au plus."],
    BadName: ["\"{0}\" isn't a logical column name.", "« {0} » n’est pas un nom logique de colonne."],
    NotColumn: ["{0} isn't a column of {1}.", "{0} n’est pas une colonne de la table {1}."],
    NotText: ["{0} isn't a text column (Single line of text).", "{0} n’est pas une colonne de texte (Une seule ligne de texte)."],
    NotLookup: ["{0} isn't a lookup to the table of Filter by field.", "{0} n’est pas une recherche vers la table de Filtrer par champ."],
    FilterPair: [
        "set Filter by field and Filter column together, or neither.",
        "définissez Filtrer par champ et Colonne de filtre ensemble, ou aucun des deux.",
    ],
    NotGuid: ["\"{0}\" isn't a view ID (a GUID).", "« {0} » n’est pas un ID de vue (un GUID)."],
    NoView: ["no view has the ID {0}.", "aucune vue n’a l’ID {0}."],
    ViewTable: ["the view is for {0}, not {1}.", "la vue porte sur {0}, pas sur {1}."],
    ViewInactive: ["the view is inactive. Activate it or use another view.", "la vue est inactive. Activez-la ou utilisez une autre vue."],
    ViewUnusable: ["the view's query or layout can't be read.", "impossible de lire la requête ou la disposition de la vue."],
    NoDefaultView: [
        "blank, and {0} has no active default lookup view. Enter a view ID.",
        "vide, et la table {0} n’a pas de vue de recherche par défaut active. Indiquez l’ID d’une vue.",
    ],
    ViewAndFetch: ["View is also set. Use View or FetchXML, not both.", "le paramètre Vue est aussi renseigné. Utilisez Vue ou FetchXML, pas les deux."],
    NotXml: ["the query isn't valid XML.", "la requête n’est pas du XML valide."],
    OneEntity: [
        "the query must be one <fetch> with one <entity> on {0}, without totals.",
        "la requête doit être un seul <fetch> contenant une seule <entity> sur {0}, sans totaux.",
    ],
    UnknownToken: [
        "{0} isn't a token FlexLookup knows. Use {value1} to {value3}, {currentuser} or {recordid}.",
        "{0} n’est pas un jeton reconnu. Utilisez {value1} à {value3}, {currentuser} ou {recordid}.",
    ],
    UnboundToken: ["{0} is used, but Filter value {1} isn't bound to a column.", "{0} est utilisé, mais Valeur de filtre {1} n’est liée à aucune colonne."],
    ListToken: [
        "{0} holds several choices. Use it on its own in a value attribute or a <value> element.",
        "{0} contient plusieurs choix. Utilisez-le seul dans un attribut value ou un élément <value>.",
    ],
    BadFilter: [
        "use one FetchXML <filter> with conditions on the lookup table's own columns.",
        "utilisez un seul <filter> FetchXML avec des conditions sur les colonnes de la table de recherche.",
    ],
    Rejected: ["Dataverse rejected the query: {0}", "Dataverse a refusé la requête : {0}"],
    BadValue: [
        "A saved value doesn't belong to this table. Contact your administrator.",
        "Une valeur enregistrée n’appartient pas à cette table. Contactez votre administrateur.",
    ],
    NoEdit: [
        "You don't have permission to change {0}.",
        "Vous n’avez pas l’autorisation de modifier {0}.",
    ],
    Locked: ["{0} can't be changed on this form.", "Impossible de modifier {0} sur ce formulaire."],
    HostChanged: [
        "The change wasn't saved to the form. Check the selected records and try again.",
        "La modification n’a pas été appliquée au formulaire. Vérifiez les enregistrements sélectionnés et réessayez.",
    ],
    BulkEdit: [
        "This field can't be changed for several records at once. Open each record to change it.",
        "Ce champ ne peut pas être modifié pour plusieurs enregistrements à la fois. Ouvrez chaque enregistrement pour le modifier.",
    ],
    OpenError: ["The record couldn't be opened.", "Impossible d’ouvrir l’enregistrement."],
    CreateError: ["The new record form couldn't be opened.", "Impossible d’ouvrir le formulaire de création."],
    Unmatched: [
        "Records that don't match this field's filter weren't added.",
        "Les enregistrements qui ne correspondent pas au filtre de ce champ n’ont pas été ajoutés.",
    ],
    NotAdded: [
        "The new record was saved, but it couldn't be checked against this field's filter, so it wasn't added. Search for it to add it.",
        "Le nouvel enregistrement a été enregistré, mais il n’a pas pu être vérifié avec le filtre de ce champ et n’a donc pas été ajouté. Recherchez-le pour l’ajouter.",
    ],
    AdvancedError: ["Advanced lookup couldn't be opened.", "Impossible d’ouvrir la recherche avancée."],
    NotChecked: [
        "The selected records couldn't be checked against this field's filter. Check them before you save.",
        "Les enregistrements sélectionnés n’ont pas pu être vérifiés avec le filtre de ce champ. Vérifiez-les avant d’enregistrer.",
    ],
} satisfies Record<string, [string, string]>;

export type Key = keyof typeof strings;
export type Translate = (key: Key, ...args: (string | number)[]) => string;
export type Detail = (t: Translate) => string;

const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

export function ownPlaceholder(text: string): boolean {
    const key = fold(text);
    return strings.SelectOrSearch.some(own => fold(own) === key);
}

export function translator(languageId: number | undefined): Translate {
    const french = languageId === 1036 || languageId === 3084 || languageId === 4108 || languageId === 2060 || languageId === 5132;
    return (key, ...args) => strings[key][french ? 1 : 0].replace(/\{(\d)\}/g, (_, i: string) => String(args[Number(i)] ?? ""));
}
