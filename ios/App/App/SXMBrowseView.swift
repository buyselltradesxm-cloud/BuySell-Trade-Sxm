import MapKit
import GoogleMobileAds
import SwiftUI
import UIKit
import WebKit

/// The native "Browse" tab: listings read straight from the marketplace's
/// public API, searchable and filterable, with a native detail screen
/// (photo pager, zoom, map, share, saved list). Saved listings and the last
/// loaded feed are kept on the device, so both still open without a network.
/// Posting and messaging open native workflows; the account stays in the web view.

struct SXMListing: Codable, Identifiable, Equatable {
    let id: String
    let title: String
    let titleFr: String?
    let titleEn: String?
    let weeklyRate: Double?
    /// Showroom selling points from the Studio Pro forms (details.f): dealer perks and warranty, rental hand-over, equipment and seats.
    let perks: [String]?
    let warranty: String?
    let handover: [String]?
    let equipment: [String]?
    let seats: Int?
    /// Studio template (details.tpl): "rentalbiz" / "realbiz" is a whole-business page ad.
    let tpl: String?
    var isBusinessPage: Bool { tpl == "rentalbiz" || tpl == "realbiz" }
    enum RentalKeys: String, CodingKey { case f, week, perks, warranty, handover, equipment, seats, tpl }
    func weeklyRateLabel(french: Bool) -> String? {
        guard category == "locvoit", let rate = weeklyRate, rate > 0 else { return nil }
        let formatter = NumberFormatter()
        formatter.numberStyle = .currency
        formatter.currencyCode = currency == "eur" ? "EUR" : "USD"
        formatter.locale = Locale(identifier: french ? "fr_FR" : "en_US")
        return (formatter.string(from: NSNumber(value: rate)) ?? String(rate)) + (french ? " / semaine (7 jours)" : " / week (7 days)")
    }

    /// "Just now", "5 h ago", "3 days ago" (website agoHTML wording).
    static func ago(_ iso: String?, french: Bool) -> String {
        let parser = ISO8601DateFormatter()
        parser.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let plain = ISO8601DateFormatter()
        guard let text = iso, let date = parser.date(from: text) ?? plain.date(from: text) else { return "" }
        let hours = max(0, Int(Date().timeIntervalSince(date) / 3600))
        if hours == 0 { return french ? "À l'instant" : "Just now" }
        if hours < 24 { return french ? "Il y a \(hours) h" : "\(hours) h ago" }
        let days = hours / 24
        if french { return days == 1 ? "Il y a 1 jour" : "Il y a \(days) jours" }
        return days == 1 ? "1 day ago" : "\(days) days ago"
    }

    /// Full international number for wa.me (same rules as the website's whatsappNumber).
    static func whatsappNumber(_ phone: String?) -> String? {
        guard let raw = phone?.trimmingCharacters(in: .whitespaces), !raw.isEmpty else { return nil }
        let d = raw.filter { $0.isNumber }
        if raw.hasPrefix("+") { return d.count >= 8 ? d : nil }
        if d.hasPrefix("00") { return String(d.dropFirst(2)) }
        if d.count == 10 && (d.hasPrefix("0690") || d.hasPrefix("0691") || d.hasPrefix("0590")) { return "590" + d.dropFirst() }
        if d.count == 7 { return "1721" + d }
        if d.count == 10 && d.hasPrefix("721") { return "1" + d }
        return d.count >= 10 ? d : nil
    }

    func displayTitle(french: Bool) -> String {
        let translated = (french ? titleFr : titleEn)?.trimmingCharacters(in: .whitespacesAndNewlines)
        return translated?.isEmpty == false ? translated! : title
    }
    let description: String?
    let category: String?
    let subcategory: String?
    let area: String?
    let side: String?
    let currency: String?
    let priceEur: Double?
    let priceUsd: Double?
    let photos: [String]?
    let thumbPhotos: [String]?
    let createdAt: String?
    /// Hidden French + English search words from the listing-keywords function (never shown).
    let searchKeywords: String?
    let sellerName: String?
    /// Seller account id, for the "Follow" button. Missing on listings cached before it existed.
    let sellerId: String?
    /// Key information (website listing-detail.js): condition id, handover mode, negotiable price.
    let condition: String?
    let delivery: String?
    let negotiable: Bool?
    let vehicle: SXMVehicle?
    /// Paid or Pro-included boost: listed first with "Sponsored" (same rule as the website and Android).
    let isBoosted: Bool?
    let isPro: Bool?
    /// Optional number the seller chose to show on the listing (website "Seller phone").
    let sellerPhone: String?
    /// "I'm looking for…" ad (website is_wanted).
    let isWanted: Bool?

    enum CodingKeys: String, CodingKey {
        case id, title, description, category, subcategory, area, side, currency, photos
        case titleFr = "title_fr", titleEn = "title_en"
        case details
        case priceEur = "price_eur", priceUsd = "price_usd", thumbPhotos = "thumb_photos", createdAt = "created_at"
        case searchKeywords = "search_keywords"
        case sellerName = "seller_name", vehicle
        case sellerId = "seller_id"
        case condition, delivery, negotiable
        case isBoosted = "is_boosted", isPro = "is_pro", sellerPhone = "seller_phone", isWanted = "is_wanted"
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        // Ids are numbers on older rows and uuids on newer ones.
        if let number = try? c.decode(Int.self, forKey: .id) { id = String(number) } else { id = try c.decode(String.self, forKey: .id) }
        title = (try? c.decode(String.self, forKey: .title)) ?? ""
        titleFr = try? c.decode(String.self, forKey: .titleFr)
        titleEn = try? c.decode(String.self, forKey: .titleEn)
        let detailsBox = try? c.nestedContainer(keyedBy: RentalKeys.self, forKey: .details)
        tpl = detailsBox.flatMap { try? $0.decode(String.self, forKey: .tpl) }
        if let details = try? c.nestedContainer(keyedBy: RentalKeys.self, forKey: .details),
           let rates = try? details.nestedContainer(keyedBy: RentalKeys.self, forKey: .f) {
            weeklyRate = (try? rates.decode(Double.self, forKey: .week)) ?? (try? rates.decode(String.self, forKey: .week)).flatMap(Double.init)
            perks = try? rates.decode([String].self, forKey: .perks)
            warranty = try? rates.decode(String.self, forKey: .warranty)
            handover = try? rates.decode([String].self, forKey: .handover)
            equipment = try? rates.decode([String].self, forKey: .equipment)
            seats = (try? rates.decode(Int.self, forKey: .seats)) ?? (try? rates.decode(String.self, forKey: .seats)).flatMap { Int($0) }
        } else {
            weeklyRate = nil
            perks = nil
            warranty = nil
            handover = nil
            equipment = nil
            seats = nil
        }
        description = try? c.decode(String.self, forKey: .description)
        category = try? c.decode(String.self, forKey: .category)
        subcategory = try? c.decode(String.self, forKey: .subcategory)
        area = try? c.decode(String.self, forKey: .area)
        side = try? c.decode(String.self, forKey: .side)
        currency = try? c.decode(String.self, forKey: .currency)
        priceEur = try? c.decode(Double.self, forKey: .priceEur)
        priceUsd = try? c.decode(Double.self, forKey: .priceUsd)
        photos = try? c.decode([String].self, forKey: .photos)
        thumbPhotos = try? c.decode([String].self, forKey: .thumbPhotos)
        createdAt = try? c.decode(String.self, forKey: .createdAt)
        searchKeywords = try? c.decode(String.self, forKey: .searchKeywords)
        sellerName = (try? c.decode(String.self, forKey: .sellerName)).flatMap { $0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : $0 }
        vehicle = try? c.decode(SXMVehicle.self, forKey: .vehicle)
        sellerId = try? c.decode(String.self, forKey: .sellerId)
        condition = try? c.decode(String.self, forKey: .condition)
        delivery = try? c.decode(String.self, forKey: .delivery)
        negotiable = try? c.decode(Bool.self, forKey: .negotiable)
        isBoosted = try? c.decode(Bool.self, forKey: .isBoosted)
        isPro = try? c.decode(Bool.self, forKey: .isPro)
        isWanted = try? c.decode(Bool.self, forKey: .isWanted)
        sellerPhone = (try? c.decode(String.self, forKey: .sellerPhone)).flatMap { $0.trimmingCharacters(in: .whitespaces).isEmpty ? nil : $0 }
    }

    /// Same broad words as the website's SEARCH_WORDS (no "sofa" or "phone": they would find the whole category).
    static let searchWords: [String: String] = [
        "voit": "vehicle vehicles vehicule vehicules car cars voiture voitures auto autos",
        "locvoit": "car cars voiture voitures",
        "immo": "property real estate immobilier",
        "elec": "electronics electronic electronique",
        "meub": "furniture meuble meubles",
        "menag": "appliance appliances electromenager",
        "mode": "fashion mode",
        "job": "job jobs emploi work travail hiring",
        "serv": "service services",
        "beauty": "beauty beaute",
        "pets": "pets animaux",
        "bat": "boat boats bateau bateaux nautique marine",
        "gaming": "gaming",
        "lois": "leisure loisirs",
        "billet": "tickets billetterie",
        "food": "food foods drinks alimentation boissons",
        "dining": "restaurant restaurants bar bars nightlife sorties",
        "tourism": "tour tours excursion excursions activity activities activite activites",
        "transport": "taxi taxis transfer transfers transfert transferts shuttle navette",
        "pro": "business gear materiel pro",
        "scooter-sale": "scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes",
        "motorbike-sale": "scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes",
        "motorbike-parts": "scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes",
        "scooter-mechanic": "scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes",
        "looking-work": "looking for work job cherche recherche emploi travail cv resume",
        "cv": "looking for work job cherche recherche emploi travail cv resume",
        "bicycle-sale": "velo velos bicycle bicycles bike bikes ebike vtt",
        "bike-equipment": "velo velos bicycle bicycles bike bikes ebike vtt"
    ]
    static func fold(_ text: String) -> String {
        text.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil).lowercased()
    }
    var isForRent: Bool {
        if category == "locvoit" { return true }
        let sub: String = subcategory ?? ""
        let starts: [String] = ["rent", "vacation-rental", "short-term", "roommates", "hotel-guesthouse", "boat-rental"]
        return starts.contains { sub.hasPrefix($0) }
    }
    /// Cars, boats and scooters to rent: shown only to someone who asks for a rental (owner, 2026-12-29). Homes show both.
    var isRentalPost: Bool {
        if category != "locvoit" && category != "bat" { return false }
        return isForRent && !SXMSearchWords.rentalExtraSubs.contains(subcategory ?? "")
    }
    var isForSale: Bool {
        if isForRent { return false }
        let sub: String = subcategory ?? ""
        return sub.hasPrefix("sale") || sub.hasSuffix("-sale") || sub == "dealer-inventory" || sub.hasPrefix("new-")
    }
    /// Every search word must appear in the listing text or in its category words, as typed or translated.
    func matches(_ terms: [String], _ words: SXMSearchWords) -> Bool {
        let own = SXMListing.fold([title, titleFr ?? "", titleEn ?? "", description ?? "", searchKeywords ?? ""].joined(separator: " "))
        let text = SXMListing.fold([title, titleFr ?? "", titleEn ?? "", description ?? "", area ?? "", searchKeywords ?? ""].joined(separator: " ")) + " " +
            (SXMListing.searchWords[category ?? ""] ?? "") + " " + (SXMListing.searchWords[subcategory ?? ""] ?? "") + " " +
            (subcategory ?? "") + (isForRent ? " rent rental rentals location locations louer" : "")
        return words.matches(text: text, own: own, terms: terms)
    }

    var photoURLs: [URL] { (photos ?? []).compactMap { $0.hasPrefix("https://") ? URL(string: $0) : nil } }
    var thumbURL: URL? {
        (thumbPhotos ?? []).first.flatMap { $0.hasPrefix("https://") ? URL(string: $0) : nil } ?? photoURLs.first
    }
    var priceLabel: String? {
        // Food & Drinks listings are menus: the site shows no price for them either.
        if category == "food" { return nil }
        let usd = currency == "usd"
        guard let amount = usd ? priceUsd : priceEur, amount > 0 else { return nil }
        let f = NumberFormatter()
        f.numberStyle = .decimal
        f.locale = Locale(identifier: "fr_FR")
        f.maximumFractionDigits = 0
        let text = f.string(from: NSNumber(value: amount)) ?? String(Int(amount))
        return usd ? "$\(text)" : "\(text) €"
    }
    var place: String {
        [area, side == "nl" ? "Sint Maarten" : "Saint-Martin"].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ", ")
    }

    /// "Posted 3 days ago".
    func postedLabel(french fr: Bool) -> String? {
        guard let raw = createdAt else { return nil }
        let iso = ISO8601DateFormatter()
        iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        guard let date = iso.date(from: raw) ?? ISO8601DateFormatter().date(from: raw) else { return nil }
        let rel = RelativeDateTimeFormatter()
        rel.locale = Locale(identifier: fr ? "fr_FR" : "en_US")
        let prefix = fr ? "Publiée " : "Posted "
        return prefix + rel.localizedString(for: min(date, Date()), relativeTo: Date())
    }

    static let vehicleSubcategories: Set<String> = ["car-sale", "motorbike-sale", "scooter-sale", "truck-sale", "dealer-inventory", "boat-sale", "jet-ski-sale"]

    /// Same rows, labels and order as the website's vehicleDetailsHTML().
    func vehicleSpecs(french fr: Bool) -> [SXMSpec] {
        guard let v = vehicle, category == "locvoit" || SXMListing.vehicleSubcategories.contains(subcategory ?? "") else { return [] }
        // Simple statements only: large mixed literals slow Xcode's type checker down to a build failure.
        var fuels: [String: String] = [:]
        fuels["gas"] = fr ? "Essence" : "Gasoline"
        fuels["diesel"] = "Diesel"
        fuels["hybrid"] = fr ? "Hybride" : "Hybrid"
        fuels["electric"] = fr ? "Électrique" : "Electric"
        fuels["other"] = fr ? "Autre" : "Other"
        var gears: [String: String] = [:]
        gears["automatic"] = fr ? "Automatique" : "Automatic"
        gears["manual"] = fr ? "Manuelle" : "Manual"
        gears["other"] = fr ? "Autre" : "Other"
        var km: String? = v.km
        if let raw = v.km, let n = Double(raw.replacingOccurrences(of: " ", with: "")) {
            let f = NumberFormatter()
            f.numberStyle = .decimal
            f.maximumFractionDigits = 0
            f.locale = Locale(identifier: fr ? "fr_FR" : "en_US")
            let number: String = f.string(from: NSNumber(value: n)) ?? raw
            km = number + " km"
        }
        var fuel: String? = nil
        if let code = v.fuel { fuel = fuels[code] ?? code }
        var gear: String? = nil
        if let code = v.transmission { gear = gears[code] ?? code }
        var specs: [SXMSpec] = []
        func add(_ label: String, _ value: String?) {
            if let value = value { specs.append(SXMSpec(label: label, value: value)) }
        }
        add(fr ? "Année" : "Year", v.year)
        if category != "locvoit" {
            add(fr ? "Kilométrage" : "Mileage", km)
            add(fr ? "Couleur" : "Color", v.color)
        }
        add(fr ? "Motorisation" : "Engine", fuel)
        add("Transmission", gear)
        add(fr ? "Intérieur / extérieur" : "Interior / exterior", v.body)
        add(fr ? "Mécanique & entretien" : "Mechanics & maintenance", v.mechanical)
        add(fr ? "Papiers & disponibilité" : "Paperwork & availability", v.docs)
        return specs
    }
}

struct SXMSpec: Identifiable {
    let label: String
    let value: String
    var id: String { label }
}

/// "Les informations clés": same rows, labels and order as the website (listing-detail.js).
extension SXMListing {
    func conditionLabel(french fr: Bool) -> String? {
        switch condition {
        case "neuf": return fr ? "Neuf" : "New"
        case "tbe": return fr ? "Très bon état" : "Very good"
        case "bon": return fr ? "Bon état" : "Good"
        case "corr": return fr ? "État correct" : "Fair"
        case "piece": return fr ? "Pour pièces" : "For parts"
        default: return nil
        }
    }

    func deliveryLabel(french fr: Bool) -> String? {
        switch delivery {
        case "pickup": return fr ? "Retrait uniquement" : "Pickup only"
        case "delivery": return fr ? "Livraison possible" : "Delivery possible"
        case "meetup": return fr ? "Rendez-vous possible" : "Meetup possible"
        default: return nil
        }
    }

    func sideLabel(french fr: Bool) -> String? {
        switch side {
        case "fr": return fr ? "Côté français" : "French side"
        case "nl": return fr ? "Côté Sint Maarten" : "Sint Maarten side"
        default: return nil
        }
    }

    func keyInfo(french fr: Bool, typeName: String?) -> [SXMSpec] {
        var rows: [SXMSpec] = []
        if let value = conditionLabel(french: fr) {
            rows.append(SXMSpec(label: fr ? "État" : "Condition", value: value))
        }
        if let value = SXMCategories.name(category, french: fr) {
            rows.append(SXMSpec(label: fr ? "Catégorie" : "Category", value: value))
        }
        if let value = typeName {
            rows.append(SXMSpec(label: "Type", value: value))
        }
        var places: [String] = []
        if let value = area, !value.isEmpty { places.append(value) }
        if let value = sideLabel(french: fr) { places.append(value) }
        if !places.isEmpty {
            rows.append(SXMSpec(label: fr ? "Lieu" : "Location", value: places.joined(separator: " · ")))
        }
        if let value = deliveryLabel(french: fr) {
            rows.append(SXMSpec(label: fr ? "Remise" : "Handover", value: value))
        }
        if negotiable == true {
            rows.append(SXMSpec(label: fr ? "Prix" : "Price", value: fr ? "Prix négociable" : "Negotiable price"))
        }
        return rows
    }

    /// Avatar colour from the seller name: same palette and hash as the website.
    static func avatarColor(_ name: String) -> Color {
        let palette: [(Double, Double, Double)] = [(11, 110, 127), (31, 122, 77), (180, 84, 45), (107, 79, 160), (163, 54, 107), (47, 93, 138)]
        var hash: UInt32 = 0
        for scalar in name.unicodeScalars {
            hash = hash &* 31 &+ scalar.value
        }
        let rgb = palette[Int(hash % UInt32(palette.count))]
        return Color(red: rgb.0 / 255, green: rgb.1 / 255, blue: rgb.2 / 255)
    }
}

/// The listing's `vehicle` column (website vehicle form). Values arrive as text or numbers; blanks are dropped.
struct SXMVehicle: Codable, Equatable {
    let year, km, color, fuel, transmission, body, mechanical, docs: String?
    enum CodingKeys: String, CodingKey { case year, km, color, fuel, transmission, body, mechanical, docs }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        // Kept as simple statements: one chained expression here timed out Xcode's type checker.
        func text(_ key: CodingKeys) -> String? {
            var value: String? = nil
            if let s = try? c.decode(String.self, forKey: key) {
                value = s
            } else if let n = try? c.decode(Double.self, forKey: key) {
                if n == n.rounded() { value = String(Int64(n)) } else { value = String(n) }
            }
            guard let raw = value else { return nil }
            let trimmed: String = raw.trimmingCharacters(in: .whitespacesAndNewlines)
            if trimmed.isEmpty { return nil }
            return trimmed
        }
        year = text(.year); km = text(.km); color = text(.color); fuel = text(.fuel)
        transmission = text(.transmission); body = text(.body); mechanical = text(.mechanical); docs = text(.docs)
    }
}

enum SXMCategories {
    static let all: [(id: String, fr: String, en: String, symbol: String)] = [
        ("voit", "Véhicules", "Vehicles", "car"),
        ("scoot", "Motos, scooters & vélos", "Motorbikes, scooters & bikes", "bicycle"),
        ("locvoit", "Location de voitures", "Car rentals", "key"),
        ("immo", "Immobilier", "Property", "house"),
        ("elec", "Électronique", "Electronics", "iphone"),
        ("meub", "Maison & meubles", "Home & furniture", "sofa"),
        ("menag", "Électroménager", "Household equipment", "washer"),
        ("mode", "Mode", "Fashion", "tshirt"),
        ("job", "Emploi", "Jobs", "briefcase"),
        ("serv", "Services", "Services", "wrench.and.screwdriver"),
        ("beauty", "Beauté", "Beauty", "sparkles"),
        ("pets", "Animaux", "Pets", "pawprint"),
        ("bat", "Bateaux", "Boats", "sailboat"),
        ("gaming", "Jeux vidéo", "Gaming", "gamecontroller"),
        ("lois", "Loisirs & sport", "Leisure & sport", "figure.walk"),
        ("billet", "Billetterie", "Tickets", "ticket"),
        ("food", "Alimentation", "Food & drinks", "cart"),
        ("dining", "Restaurants & bars", "Restaurants & bars", "fork.knife"),
        ("tourism", "Excursions & activités", "Tours & activities", "binoculars"),
        ("transport", "Taxis & transferts", "Taxis & transfers", "bus"),
        ("pro", "Matériel pro", "Business gear", "hammer"),
        ("autres", "Plus", "More", "ellipsis.circle")
    ]
    /// A-Z in the shown language, "More" last (same order as the website).
    static func sorted(french: Bool) -> [(id: String, fr: String, en: String, symbol: String)] {
        let locale = Locale(identifier: french ? "fr" : "en")
        let rest = all.filter { $0.id != "autres" }
        let ordered = rest.sorted { a, b in
            let left = french ? a.fr : a.en
            let right = french ? b.fr : b.en
            return left.compare(right, options: [.caseInsensitive, .diacriticInsensitive], locale: locale) == .orderedAscending
        }
        let more = all.filter { $0.id == "autres" }
        return ordered + more
    }
    static func name(_ id: String?, french: Bool) -> String? {
        all.first { $0.id == id }.map { french ? $0.fr : $0.en }
    }
}

/// French <-> English search words from the website's search-words.json (same list as the site and Android):
/// "fridge" also finds "frigo". Empty until loaded (or offline); search then works untranslated.
struct SXMSearchWords {
    private(set) var translations: [String: [String]] = [:]
    private(set) var phrases: [String] = []

    init() {}
    init(json: Data) throws {
        struct File: Decodable { let groups: [[String]]; let notAsTranslation: [String]? }
        let file = try JSONDecoder().decode(File.self, from: json)
        let skip = Set(file.notAsTranslation ?? [])
        var map: [String: [String]] = [:]
        for group in file.groups {
            for word in group {
                for other in group where other != word && !skip.contains(other) && !(map[word] ?? []).contains(other) {
                    map[word, default: []].append(other)
                }
            }
        }
        translations = map
        phrases = map.keys.filter { $0.contains(" ") }.sorted { $0.count > $1.count }
    }

    private static func wordSet(_ text: String) -> Set<String> { Set(text.split(separator: " ").map(String.init)) }
    static let rentWords = wordSet("rent rents rental rentals renting hire louer loue location locations loyer")
    static let saleWords = wordSet("sale vendre vente buy acheter achat")
    static let fillerWords = wordSet("a an the for in to of my de du des d la le les un une en pour")
    static let carWords = wordSet("car cars auto autos automobile automobiles voiture voitures vehicle vehicles vehicule vehicules")
    static let anyCarWords = wordSet("used new occasion neuf neuve second hand")
    static let exactWords = wordSet("car cars auto autos automobile automobiles voiture voitures vehicle vehicles vehicule vehicules moto motos motorcycle motorcycles scooter scooters boat boats bateau bateaux jetski nautique house")
    static let jobWords = wordSet("job jobs emploi emplois travail work hiring")
    static let seekerWords = wordSet("looking seeking cherche recherche")
    static let cvWords = wordSet("cv resume")
    static let seekerSubs = wordSet("looking-work cv")
    static let notJobOffers = wordSet("paid-job-post training")
    // Just "car", "boat" or "scooter": hide its parts, trailers and repairs.
    static let boatWords = wordSet("boat boats bateau bateaux")
    static let motoWords = wordSet("scooter scooters moto motos motorcycle motorcycles motorbike motorbikes bike bikes velo velos bicycle bicycles")
    static let carHidden = wordSet("vehicle-trailers auto-parts car-accessories truck-parts mechanic auto-body-repair towing car-installations car-wash vehicle-import dealer-account")
    static let boatHidden = wordSet("jet-ski-sale marine-trailer marine-parts marine-service")
    static let motoHidden = wordSet("motorbike-parts helmets-gear scooter-mechanic")
    static let plainHiddenCats = wordSet("serv tourism transport")
    static let rentalExtraSubs = wordSet("rental-concierge rental-tour")

    /// "car" means a car to buy, "car rental" a car to rent; "job" companies hiring. Same rules as the website's refineSearch().
    static func refineSearch(_ list: [SXMListing], query: String, inRentals: Bool) -> [SXMListing] {
        let words: [String] = normalize(query).split(separator: " ").map(String.init).filter { !fillerWords.contains($0) }
        if words.isEmpty { return list }
        func has(_ set: Set<String>) -> Bool { words.contains { set.contains($0) } }
        if inRentals || has(rentWords) { return list.filter { !$0.isForSale } }
        let buying: Bool = has(saleWords)
        let job: Bool = has(jobWords)
        let seeker: Bool = has(cvWords) || (job && has(seekerWords))
        let onlyJob: Bool = words.allSatisfy { jobWords.contains($0) }
        var vehicleWords: Set<String> = []
        var hidden: Set<String> = []
        if has(carWords) {
            vehicleWords = carWords
            hidden = carHidden
        } else if has(boatWords) {
            vehicleWords = boatWords
            hidden = boatHidden
        } else if has(motoWords) {
            vehicleWords = motoWords
            hidden = motoHidden
        }
        let vehicle: Bool = !vehicleWords.isEmpty
        let plain: Bool = vehicle && words.allSatisfy { vehicleWords.contains($0) || saleWords.contains($0) || anyCarWords.contains($0) }
        let kept: [SXMListing] = list.filter { l in
            let sub: String = l.subcategory ?? ""
            let cat: String = l.category ?? ""
            if seeker { return seekerSubs.contains(sub) }
            if job && seekerSubs.contains(sub) { return false }
            if onlyJob && (cat != "job" || notJobOffers.contains(sub)) { return false }
            if l.isForRent {
                if buying { return false }
                if vehicle && cat != "immo" { return false }
                if l.isRentalPost { return false }
            }
            if plain && (plainHiddenCats.contains(cat) || hidden.contains(sub)) { return false }
            return true
        }
        if !kept.isEmpty { return kept }
        // Nothing left: the closest results, but never a rental, nor a spray "job" for someone who wants work.
        let wantsWork: Bool = seeker || onlyJob
        return list.filter { l in
            if l.isRentalPost { return false }
            return l.category == "job" || !wantsWork
        }
    }

    /// Lowercase, no accents, only letters and digits: the same text the website searches.
    static func normalize(_ text: String) -> String {
        let folded = text.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil).lowercased()
        let kept = folded.unicodeScalars.map { $0.isASCII && CharacterSet.alphanumerics.contains($0) ? Character($0) : " " }
        return String(kept).split(separator: " ").joined(separator: " ")
    }

    /// Query words, keeping known phrases ("washing machine") together so they translate as one.
    func terms(_ query: String) -> [String] {
        var q = " " + Self.normalize(query) + " "
        var out: [String] = []
        for p in phrases where q.contains(" \(p) ") {
            out.append(p)
            q = q.replacingOccurrences(of: " \(p) ", with: " ")
        }
        let all: [String] = out + q.split(separator: " ").map(String.init)
        // "the car", "sofa for sale": little words and "for sale" are not looked for in the listing.
        // "looking for work" keeps "work": refineSearch() puts the job seekers first.
        let job: Bool = all.contains { Self.jobWords.contains($0) }
        let skipped: Set<String> = Self.fillerWords.union(Self.saleWords).union(job ? Self.seekerWords : [])
        let useful: [String] = all.filter { term in
            term.split(separator: " ").map(String.init).contains { !skipped.contains($0) }
        }
        return useful.isEmpty ? all : useful
    }

    func alternatives(_ word: String) -> [String] {
        if let alts = translations[word] { return alts }
        if word.count > 3, word.hasSuffix("s") || word.hasSuffix("x") { return translations[String(word.dropLast())] ?? [] }
        return []
    }

    /// From the start of a word only: "table" must not find "comfortable". "car" must be the whole word, and so
    /// must one or two letters ("ac", "tv"), or be followed by a number ("ps" finds "ps5").
    static func found(_ term: String, in all: String) -> Bool {
        if exactWords.contains(term) { return all.contains(" " + term + " ") }
        if term.count < 3 { return all.range(of: " " + term + "[0-9]* ", options: .regularExpression) != nil }
        return all.contains(" " + term)
    }

    /// `text` (listing + category words) and `own` (the seller's title and description) are already folded.
    /// Translations only look at `own`, so "house" does not find every "Maison & meubles" listing, and must
    /// be a whole word (plural allowed), so "ac" never matches "achat".
    func matches(text: String, own: String, terms: [String]) -> Bool {
        let all = " " + Self.normalize(text) + " "
        let padded = " " + Self.normalize(own) + " "
        return terms.allSatisfy { term in
            Self.found(term, in: all) || alternatives(term).contains { alt in
                padded.contains(" \(alt) ") || padded.contains(" \(alt)s ") || padded.contains(" \(alt)x ")
            }
        }
    }
}

@MainActor
final class SXMBrowseModel: ObservableObject {
    static let supabaseURL = "https://szhaxlmronirhnntlwyb.supabase.co"
    // The public "anon" key, the same one the website ships: it only reads what any visitor can see.
    static let anonKey = "sb_publishable_2EgfSBNrfE-5rIC2qS__tg_dCoEFyac"
    private static let cacheKey = "sxm.browse.cache"
    private static let savedKey = "sxm.browse.saved"

    @Published var listings: [SXMListing] = []
    /// Pro logos by seller id (seller_brands: only running Pro plans with a logo in our own storage).
    @Published var brandLogos: [String: URL] = [:]
    @Published var saved: [SXMListing] = []
    @Published var loading = false
    @Published var offline = false
    @Published var french: Bool
    @Published var showingSaved = false
    @Published var adsAllowed = false
    @Published var discoverVisible = true
    var sponsoredOrigin = URL(string: "https://buyselltradesxm.com")!
    @Published var searchWords = SXMSearchWords()
    private var loadedOnce = false

    /// Opens the authenticated native conversation with this listing's seller.
    var contact: (SXMListing) -> Void = { _ in }
    /// A native listing page closed: a natural break for the throttled full-screen ad (native-admob.js).
    var detailClosed: () -> Void = {}
    /// Reads (change false) or toggles (change true) "follow this seller". nil = own listing.
    var follow: (_ sellerId: String, _ change: Bool) async throws -> Bool? = { _, _ in false }
    /// Subcategory display name ("Scooters à vendre"), nil until the website schema is loaded.
    var subcategoryName: (_ category: String?, _ subcategory: String?) -> String? = { _, _ in nil }
    /// Subcategories of a category, in the website's order and language (empty until the site's list is loaded).
    var subcategories: (_ category: String) -> [SXMSubcategoryChoice] = { _ in [] }
    /// Bumped when the website's category list arrives or changes language, so the home screen redraws.
    @Published var catalogRevision = 0
    var post: () -> Void = {}
    /// Owner tools for your own listing: the website listing page (edit, sold, delete) and the Messages tab.
    var manage: (SXMListing) -> Void = { _ in }
    /// Opens the website's directory of agencies: "estate" or "rental" (pro-page.js, ?agencies=).
    var agencies: (String) -> Void = { _ in }
    /// Opens the website's page of one business (pro-page.js, ?business=seller id).
    var business: (String) -> Void = { _ in }
    /// Listing pages on screen: the home cards don't change while one is open (a changed link would close it).
    var detailsOpen = 0
    var messages: () -> Void = {}
    var alerts: () -> Void = {}
    var languageChanged: (Bool) -> Void = { _ in }

    init(french: Bool) {
        self.french = french
        listings = Self.load(Self.cacheKey)
        saved = Self.load(Self.savedKey)
    }

    /// First appearance only; coming back from a detail screen must not reload the feed.
    func loadOnce() async {
        guard !loadedOnce else { return }
        loadedOnce = true
        await refresh()
        await loadSearchWords()
    }

    // shortcut: the word list is not kept offline, so offline search is untranslated; cache it like the feed if that matters.
    private func loadSearchWords() async {
        guard let url = URL(string: "https://buyselltradesxm.com/search-words.json"),
              let result = try? await URLSession.shared.data(from: url),
              (result.1 as? HTTPURLResponse)?.statusCode == 200,
              let words = try? SXMSearchWords(json: result.0) else { return }
        searchWords = words
    }

    func refresh() async {
        loading = true
        defer { loading = false }
        var parts = URLComponents(string: "\(Self.supabaseURL)/rest/v1/listings")!
        parts.queryItems = [
            URLQueryItem(name: "select", value: "id,title,title_fr,title_en,details,description,category,subcategory,area,side,currency,price_eur,price_usd,photos,thumb_photos,created_at,search_keywords,seller_name,seller_id,condition,delivery,negotiable,vehicle,is_boosted,is_pro,seller_phone,is_wanted"),
            URLQueryItem(name: "seller_id", value: "not.is.null"),
            URLQueryItem(name: "or", value: "(status.is.null,status.in.(active,reserved))"),
            URLQueryItem(name: "order", value: "is_boosted.desc.nullslast,created_at.desc"),
            URLQueryItem(name: "limit", value: "300")
        ]
        var request = URLRequest(url: parts.url!, timeoutInterval: 15)
        request.setValue(Self.anonKey, forHTTPHeaderField: "apikey")
        request.setValue("Bearer \(Self.anonKey)", forHTTPHeaderField: "Authorization")
        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
            let rows = try JSONDecoder().decode([SXMListing].self, from: data).filter { !$0.title.isEmpty }
            listings = rows
            let current = Dictionary(uniqueKeysWithValues: rows.map { ($0.id, $0) })
            saved = saved.map { current[$0.id] ?? $0 }
            Self.store(saved, Self.savedKey)
            offline = false
            Self.store(rows, Self.cacheKey)
            // Not awaited: the refresh spinner must not wait for the logos request.
            Task { await loadBrandLogos(rows) }
        } catch {
            // Keep showing the last feed loaded on this device.
            offline = true
        }
    }

    private func loadBrandLogos(_ rows: [SXMListing]) async {
        var ids: [String] = []
        for row in rows where row.isPro == true {
            if let id = row.sellerId, !ids.contains(id) { ids.append(id) }
        }
        guard !ids.isEmpty, let url = URL(string: "\(Self.supabaseURL)/rest/v1/rpc/seller_brands") else { return }
        var request = URLRequest(url: url, timeoutInterval: 15)
        request.httpMethod = "POST"
        request.setValue(Self.anonKey, forHTTPHeaderField: "apikey")
        request.setValue("Bearer \(Self.anonKey)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try? JSONSerialization.data(withJSONObject: ["p_ids": Array(ids.prefix(200))])
        guard let (data, _) = try? await URLSession.shared.data(for: request),
              let list = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else { return }
        let own = "\(Self.supabaseURL)/storage/v1/object/public/"
        var logos: [String: URL] = [:]
        for item in list {
            guard let id = item["id"] as? String, let logo = item["business_logo"] as? String,
                  logo.hasPrefix(own), let link = URL(string: logo) else { continue }
            logos[id] = link
        }
        brandLogos = logos
    }

    func isSaved(_ l: SXMListing) -> Bool { saved.contains { $0.id == l.id } }

    func toggleSaved(_ l: SXMListing) {
        if isSaved(l) { saved.removeAll { $0.id == l.id } } else { saved.insert(l, at: 0) }
        Self.store(saved, Self.savedKey)
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
    }

    func shareURL(_ l: SXMListing) -> URL {
        URL(string: "https://buyselltradesxm.com/?listing=\(l.id)")!
    }

    private static func load(_ key: String) -> [SXMListing] {
        guard let data = UserDefaults.standard.data(forKey: key) else { return [] }
        return (try? JSONDecoder().decode([SXMListing].self, from: data)) ?? []
    }

    private static func store(_ rows: [SXMListing], _ key: String) {
        if let data = try? JSONEncoder().encode(rows) { UserDefaults.standard.set(data, forKey: key) }
    }
}

extension SXMListing {
    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encode(title, forKey: .title)
        try c.encodeIfPresent(titleFr, forKey: .titleFr)
        try c.encodeIfPresent(titleEn, forKey: .titleEn)
        let hasRates = weeklyRate != nil || perks != nil || warranty != nil || handover != nil || equipment != nil || seats != nil
        if hasRates || tpl != nil {
            var details = c.nestedContainer(keyedBy: RentalKeys.self, forKey: .details)
            try details.encodeIfPresent(tpl, forKey: .tpl)
            if hasRates {
                var rates = details.nestedContainer(keyedBy: RentalKeys.self, forKey: .f)
                try rates.encodeIfPresent(weeklyRate, forKey: .week)
                try rates.encodeIfPresent(perks, forKey: .perks)
                try rates.encodeIfPresent(warranty, forKey: .warranty)
                try rates.encodeIfPresent(handover, forKey: .handover)
                try rates.encodeIfPresent(equipment, forKey: .equipment)
                try rates.encodeIfPresent(seats, forKey: .seats)
            }
        }
        try c.encodeIfPresent(isPro, forKey: .isPro)
        try c.encodeIfPresent(description, forKey: .description)
        try c.encodeIfPresent(category, forKey: .category)
        try c.encodeIfPresent(area, forKey: .area)
        try c.encodeIfPresent(side, forKey: .side)
        try c.encodeIfPresent(currency, forKey: .currency)
        try c.encodeIfPresent(priceEur, forKey: .priceEur)
        try c.encodeIfPresent(priceUsd, forKey: .priceUsd)
        try c.encodeIfPresent(photos, forKey: .photos)
        try c.encodeIfPresent(thumbPhotos, forKey: .thumbPhotos)
        try c.encodeIfPresent(createdAt, forKey: .createdAt)
        try c.encodeIfPresent(subcategory, forKey: .subcategory)
        try c.encodeIfPresent(searchKeywords, forKey: .searchKeywords)
        try c.encodeIfPresent(sellerName, forKey: .sellerName)
        try c.encodeIfPresent(sellerId, forKey: .sellerId)
        try c.encodeIfPresent(condition, forKey: .condition)
        try c.encodeIfPresent(delivery, forKey: .delivery)
        try c.encodeIfPresent(negotiable, forKey: .negotiable)
        try c.encodeIfPresent(vehicle, forKey: .vehicle)
    }
}

private let sea = Color(red: 11 / 255, green: 110 / 255, blue: 127 / 255)
private let ink = Color(red: 19 / 255, green: 42 / 255, blue: 46 / 255)

/// The brand name next to the logo: each word drops in, then a light sweep crosses it every few seconds.
/// Kept as simple statements: long mixed expressions time out in the Swift compiler.
struct SXMBrandTitle: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var shown = false
    @State private var sweep: CGFloat = -1
    private let sun = Color(red: 242 / 255, green: 183 / 255, blue: 5 / 255)
    private let coral = Color(red: 228 / 255, green: 87 / 255, blue: 46 / 255)

    private func word(_ text: String, _ color: Color, _ order: Double, spacing: CGFloat = 0) -> some View {
        Text(text)
            .kerning(spacing)
            .foregroundColor(color)
            .opacity(shown ? 1 : 0)
            .offset(y: shown ? 0 : -10)
            .scaleEffect(shown ? 1 : 0.6)
            .animation(reduceMotion ? nil : .spring(response: 0.45, dampingFraction: 0.55).delay(order * 0.12), value: shown)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 4) {
                word("Buy", sea, 0)
                word("Sell", sun, 1)
                word("Trade", coral, 2)
            }
            .font(.system(size: 22, weight: .heavy, design: .rounded))
        }
        // No "SXM" line (owner, 2026-12-22); the whole name always shows, shrinking down to ~14 pt on narrow phones.
        .lineLimit(1)
        .minimumScaleFactor(0.64)
        .overlay(shine.mask(VStack(alignment: .leading, spacing: 0) {
            Text("Buy Sell Trade").font(.system(size: 22, weight: .heavy, design: .rounded))
        }.lineLimit(1).minimumScaleFactor(0.64)))
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Buy Sell Trade")
        .accessibilityAddTraits(.isHeader)
        .onAppear(perform: start)
    }

    private var shine: some View {
        GeometryReader { box in
            LinearGradient(colors: [.clear, Color.white.opacity(0.8), .clear], startPoint: .leading, endPoint: .trailing)
                .frame(width: box.size.width * 0.4)
                .offset(x: sweep * box.size.width)
        }
        .allowsHitTesting(false)
    }

    private func start() {
        if reduceMotion {
            shown = true
            return
        }
        shown = true
        sweep = -0.5
        withAnimation(.easeInOut(duration: 1.4).delay(0.9).repeatForever(autoreverses: false).delay(2.5)) {
            sweep = 1.2
        }
    }
}
private let paper = Color(red: 251 / 255, green: 247 / 255, blue: 239 / 255)

private enum SXMAreas {
    static let french = ["Marigot", "Concordia", "Agrément", "Galisbay", "Hameau du Pont", "Saint-James", "Bellevue", "Sandy Ground", "Baie Nettlé", "Terres Basses", "Grand Case", "La Savane", "Cul-de-Sac", "Anse Marcel", "Colombier", "Rambaud", "Saint-Louis", "Friar's Bay", "Quartier d'Orléans", "Oyster Pond", "Baie Orientale"]
    static let dutch = ["Philipsburg", "Simpson Bay", "Cole Bay", "Maho", "Beacon Hill", "Cupecoy", "Mullet Bay", "Lowlands", "Pelican Key", "Cay Bay", "Cay Hill", "Little Bay", "Belair", "Point Blanche", "Guana Bay", "Dawn Beach", "Oyster Pond", "Dutch Quarter", "Middle Region", "Madame Estate", "Sucker Garden", "Belvedere", "Defiance", "St. Peters", "Saunders", "South Reward", "Ebenezer", "Cul de Sac", "St. John's Estate", "Mary's Estate / Mary's Fancy", "Sentry Hill", "Pond Island", "Indigo Bay", "Orange Grove", "Billy Folly", "Point Pirouette"]
}

struct SXMBrowseView: View {
    @ObservedObject var model: SXMBrowseModel
    @State private var query = ""
    @State private var category: String?
    @State private var side: String?
    @State private var area: String?
    /// "" all, "user" individuals, "pro", "wanted" (same tabs as the website).
    @State private var kindFilter = ""
    @State private var showFilters = false
    @State private var sponsoredRevision = 0
    /// Vehicles > Dealer inventory is open (Car rentals is always a showroom).
    @State private var dealerShowroom = false
    @State private var showroomSeller: String?
    /// Subcategory picked in the chip row under the categories (nil = the whole category).
    @State private var subcategory: String?
    /// One page of the feed, same as the website: it stops here until "Show more listings" is tapped.
    @State private var visibleLimit = SXMBrowseView.feedPage
    /// Sort picked next to the list title: "" = as before (random on the home feed), new, old, low, high.
    @State private var sort = ""
    static let feedPage = 12
    /// Business cards on the home feed show their next listing every 8 s (website HOME_TURN_MS).
    @State private var turn = 0
    private let turnTimer = Timer.publish(every: 8, on: .main, in: .common).autoconnect()
    // Fresh finds carousel (owner 2026-12-28): opens on the latest posts, then every 5 s one card under
    // the newest fades into a post further down. feedOrder is the order after those moves.
    @State private var feedOrder: [String] = []
    @State private var feedTouchedAt = Date.distantPast
    private let feedCarouselTimer = Timer.publish(every: 5, on: .main, in: .common).autoconnect()
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    private var fr: Bool { model.french }
    private var showroomMode: SXMShowroomMode? {
        if model.showingSaved || searching { return nil }
        if category == "locvoit" { return .rental }
        if category == "voit" && dealerShowroom { return .dealer }
        return nil
    }
    private var dealerCount: Int { model.listings.filter { $0.subcategory == "dealer-inventory" }.count }
    /// Searching looks at every listing and puts the results right under the search box,
    /// above the keyboard: the banner and category/area filters step aside until the box is empty.
    private var searching: Bool { !model.searchWords.terms(query).isEmpty }
    /// The rentals a search found but does not show: the empty page offers them behind a button.
    private var hiddenRentals: [SXMListing] {
        let terms = model.searchWords.terms(query)
        if terms.isEmpty || model.showingSaved { return [] }
        return model.listings.filter { $0.isRentalPost && $0.matches(terms, model.searchWords) }
    }
    private var rentalsLabel: String {
        let cars: Bool = hiddenRentals.allSatisfy { $0.subcategory == "rental-car" || $0.subcategory == "rental-vip" }
        if cars { return fr ? "Voir les voitures à louer" : "See cars to rent" }
        return fr ? "Voir les locations" : "See rentals"
    }
    private var shown: [SXMListing] {
        let terms = model.searchWords.terms(query)
        let source = model.showingSaved ? model.saved : model.listings
        if !terms.isEmpty {
            let found = source.filter { $0.matches(terms, model.searchWords) }
            return model.showingSaved ? found : SXMSearchWords.refineSearch(found, query: query, inRentals: category == "locvoit")
        }
        return source.filter { l in
            (category == nil || l.category == category) &&
            (showroomMode != .dealer || l.subcategory == "dealer-inventory") &&
            (subcategory == nil || l.subcategory == subcategory) &&
            (side == nil || l.side == side) &&
            (area.map { l.area?.localizedCaseInsensitiveCompare($0) == .orderedSame } ?? true) &&
            kindMatches(l)
        }
    }
    /// Plain home feed: no category, search, place or seller-type filter (same rule as the website).
    private var homeFeed: Bool {
        sort.isEmpty && !model.showingSaved && category == nil && subcategory == nil && side == nil && area == nil &&
            query.trimmingCharacters(in: .whitespaces).isEmpty && kindFilter.isEmpty
    }
    private var feed: (rows: [SXMListing], counts: [String: Int]) {
        if !homeFeed { return (SXMBrowseView.sorted(shown, by: sort), [:]) }
        // Fresh finds always opens on the latest posts (owner, 2026-12-27).
        let grouped = SXMBrowseView.onePerBusiness(SXMBrowseView.sorted(shown, by: "new"), turn: turn)
        var byKey: [String: SXMListing] = [:]
        for l in grouped.rows { byKey[SXMBrowseView.feedKey(l, grouped.counts)] = l }
        let moved: [SXMListing] = feedOrder.compactMap { byKey[$0] }
        // A new or removed post changes the set: back to newest first.
        if feedOrder.count != grouped.rows.count || moved.count != grouped.rows.count { return grouped }
        return (moved, grouped.counts)
    }
    /// A business card keeps its place while its listing changes, so it is known by its seller.
    static func feedKey(_ l: SXMListing, _ counts: [String: Int]) -> String {
        if l.isPro == true, let seller = l.sellerId, counts[seller] != nil { return "seller:" + seller }
        return l.id
    }
    /// The newest post stays first. One other card near the top changes places with a post not drawn yet.
    private func swapFreshCard() {
        if Date().timeIntervalSince(feedTouchedAt) < 3 { return }
        let home = feed
        var keys: [String] = home.rows.map { SXMBrowseView.feedKey($0, home.counts) }
        // shortcut: only the 5 cards under the newest move; follow the scroll position if movement is wanted further down.
        let top: Int = min(visibleLimit, 6)
        if keys.count <= visibleLimit || top < 2 { return }
        keys.swapAt(Int.random(in: 1..<top), Int.random(in: visibleLimit..<keys.count))
        feedOrder = keys
    }
    /// created_at comes from one database column, so the text order is the date order.
    static func sorted(_ rows: [SXMListing], by sort: String) -> [SXMListing] {
        if sort == "new" { return rows.sorted { ($0.createdAt ?? "") > ($1.createdAt ?? "") } }
        if sort == "old" { return rows.sorted { ($0.createdAt ?? "") < ($1.createdAt ?? "") } }
        if sort != "low" && sort != "high" { return rows }
        // Listings that show no price stay at the end, whichever way the prices go.
        let priced = rows.filter { $0.priceLabel != nil }
        let unpriced = rows.filter { $0.priceLabel == nil }
        let ordered = priced.sorted { a, b in
            let left: Double = a.priceUsd ?? 0
            let right: Double = b.priceUsd ?? 0
            return sort == "low" ? left < right : left > right
        }
        return ordered + unpriced
    }
    private var sortMenu: some View {
        Menu {
            Picker(fr ? "Trier par" : "Sort by", selection: $sort) {
                Text(fr ? "Sélection" : "Featured").tag("")
                Text(fr ? "Plus récentes" : "Newest first").tag("new")
                Text(fr ? "Plus anciennes" : "Oldest first").tag("old")
                Text(fr ? "Prix croissant" : "Price: low to high").tag("low")
                Text(fr ? "Prix décroissant" : "Price: high to low").tag("high")
            }
        } label: {
            Label(fr ? "Trier" : "Sort", systemImage: "arrow.up.arrow.down")
                .font(.subheadline.weight(.bold))
                .padding(.horizontal, 14).padding(.vertical, 7)
                .foregroundColor(sort.isEmpty ? ink : .white)
                .background(Capsule().fill(sort.isEmpty ? Color.white : sea))
        }
    }
    /// Home feed (owner, 2026-12-21, same as the website): a Pro business with 3+ listings gets one card,
    /// where its first listing would be, that takes turns through its listings. Its whole-business page ad
    /// stays on its business page. counts: seller id -> number of listings, for the "See all" button.
    static func onePerBusiness(_ rows: [SXMListing], turn: Int) -> (rows: [SXMListing], counts: [String: Int]) {
        var groups: [String: [SXMListing]] = [:]
        for l in rows where l.isPro == true && !l.isBusinessPage {
            if let seller = l.sellerId { groups[seller, default: []].append(l) }
        }
        groups = groups.filter { $0.value.count >= 3 }
        if groups.isEmpty { return (rows, [:]) }
        var placed = Set<String>()
        var out: [SXMListing] = []
        for l in rows {
            guard l.isPro == true, let seller = l.sellerId, let group = groups[seller] else { out.append(l); continue }
            if placed.insert(seller).inserted {
                // The business's newest listing first, then each turn shows the next one.
                // The very first card of the page never turns: it is the latest post.
                out.append(group[(out.isEmpty ? 0 : turn) % group.count])
            }
        }
        return (out, groups.mapValues { $0.count })
    }
    private func kindMatches(_ l: SXMListing) -> Bool {
        switch kindFilter {
        case "pro": return l.isPro == true
        case "user": return l.isPro != true
        case "wanted": return l.isWanted == true
        default: return true
        }
    }
    private var kindChips: some View {
        let options: [(String, String)] = [("", fr ? "Toutes" : "All"), ("user", fr ? "Particuliers" : "Individuals"),
                                           ("pro", "Pro")]
        return ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                ForEach(options, id: \.0) { option in
                    let picked = kindFilter == option.0
                    Button { kindFilter = option.0 } label: {
                        Text(option.1).font(.subheadline.weight(.bold))
                            .padding(.horizontal, 14).padding(.vertical, 7)
                            .foregroundColor(picked ? .white : ink)
                            .background(Capsule().fill(picked ? sea : Color.white))
                            .overlay(Capsule().stroke(picked ? sea : ink.opacity(0.15), lineWidth: 1.5))
                    }
                    .accessibilityAddTraits(picked ? .isSelected : [])
                }
            }.padding(.horizontal, 20)
        }
    }
    var body: some View {
        NavigationView {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    header
                    search
                    if !model.showingSaved && model.discoverVisible && model.adsAllowed {
                        SXMInlineAdSection(french: fr, maxHeight: 60, unit: SXMAdUnit.homeTop).padding(.horizontal, 20)
                    }
                    if !searching {
                        if !model.showingSaved { spotlight }
                        shortcuts
                        if !model.showingSaved, let picked = category, showroomMode != .dealer {
                            subcategoryChips(picked)
                        }
                        locationPicker
                        if !model.showingSaved { kindChips }
                    }
                    if model.offline {
                        Label(fr ? "Hors ligne : dernières annonces enregistrées" : "Offline: previously saved listings", systemImage: "wifi.slash")
                            .font(.footnote).foregroundColor(ink).padding(.horizontal, 20)
                    }
                    if category == "voit" && !dealerShowroom && !model.showingSaved && !searching {
                        SXMShowroomEntry(count: dealerCount, french: fr) { dealerShowroom = true; showroomSeller = nil }
                    }
                    if (category == "immo" || category == "locvoit") && !model.showingSaved && !searching {
                        SXMAgencyEntry(estate: category == "immo", french: fr) { model.agencies(category == "immo" ? "estate" : "rental") }
                    }
                    if showroomMode == nil {
                        HStack {
                            Text(model.showingSaved ? (fr ? "Vos favoris" : "Your saved finds") : (fr ? "Annonces récentes" : "Fresh finds"))
                                .font(.system(size: 25, weight: .bold, design: .rounded))
                                .foregroundColor(ink)
                                .accessibilityAddTraits(.isHeader)
                            Spacer()
                            sortMenu
                        }.padding(.horizontal, 20)
                    }
                    if let mode = showroomMode {
                        SXMShowroom(mode: mode, listings: shown, model: model, seller: $showroomSeller)
                    } else if shown.isEmpty {
                        VStack(spacing: 12) {
                            if model.loading { ProgressView() }
                            else {
                                Image(systemName: model.showingSaved ? "heart" : "magnifyingglass").font(.largeTitle)
                                Text(fr ? "Aucune annonce trouvée" : "No listings found").font(.headline)
                                if !hiddenRentals.isEmpty {
                                    Text(fr ? "Personne n'en vend pour le moment." : "Nobody is selling this right now.").font(.subheadline)
                                    Button(rentalsLabel) { query += fr ? " location" : " rental" }.buttonStyle(.borderedProminent)
                                }
                                Button(fr ? "Effacer les filtres" : "Clear filters") { query = ""; category = nil; side = nil; area = nil }
                            }
                        }.foregroundColor(ink).frame(maxWidth: .infinity).padding(24)
                    } else {
                        let home = feed
                        SXMListingGrid(listings: Array(home.rows.prefix(visibleLimit)), model: model, sponsoredRevision: sponsoredRevision,
                                       businessCounts: home.counts)
                        if home.rows.count > visibleLimit {
                            // No button (owner, 2026-12-14): the next 12 appear when the visitor nears the end.
                            SXMLoadMoreTrigger {
                                visibleLimit += SXMBrowseView.feedPage
                            }
                            .id(visibleLimit)
                        }
                    }
                    if !model.showingSaved && model.discoverVisible {
                        // Same view across pull-to-refresh: rebuilding it made the ads disappear.
                        SXMSponsoredSection(origin: model.sponsoredOrigin, placement: "content-1", french: fr)
                            .padding(.horizontal, 20)
                    }
                    Button { model.post() } label: {
                        Label(fr ? "Un objet à vendre ? Ajoutez vos photos" : "Selling something? Add your photos", systemImage: "camera")
                            .font(.subheadline.weight(.semibold)).padding(18)
                            .frame(maxWidth: .infinity).foregroundColor(.white)
                            .background(RoundedRectangle(cornerRadius: 18).fill(sea))
                    }.padding(.horizontal, 20)
                    // Last block of Discover: inside the scroll view, so it never covers a listing or the tab bar.
                    if !model.showingSaved && model.discoverVisible && model.adsAllowed {
                        SXMInlineAdSection(french: fr, maxHeight: 250, unit: SXMAdUnit.homeBottom).padding(.horizontal, 20)
                    }
                }.padding(.vertical, 20)
            }
            .background(paper.ignoresSafeArea())
            .bottomAd(model.showingSaved && model.adsAllowed, french: model.french)
            .refreshable { await model.refresh(); sponsoredRevision += 1; turn = 0; feedOrder = [] }
            .navigationBarHidden(true)
            .sheet(isPresented: $showFilters) { filters }
        }
        .navigationViewStyle(.stack).accentColor(sea)
        .task { await model.loadOnce() }
        .onChange(of: model.showingSaved) { _ in query = ""; category = nil; side = nil; area = nil }
        .onChange(of: category) { _ in dealerShowroom = false; showroomSeller = nil; subcategory = nil }
        // Any filter or search change gives a different result set: start that list at page one.
        .onChange(of: shown.count) { _ in visibleLimit = SXMBrowseView.feedPage; feedOrder = [] }
        .onChange(of: sort) { _ in visibleLimit = SXMBrowseView.feedPage }
        .onReceive(turnTimer) { _ in
            if homeFeed && model.discoverVisible && model.detailsOpen == 0 && !reduceMotion { turn += 1 }
        }
        .onReceive(feedCarouselTimer) { _ in
            if homeFeed && model.discoverVisible && model.detailsOpen == 0 && !reduceMotion {
                withAnimation(.easeInOut(duration: 0.6)) { swapFreshCard() }
            }
        }
        .simultaneousGesture(DragGesture(minimumDistance: 0).onChanged { _ in feedTouchedAt = Date() })
        // Coming back to Discover or to the app starts again from the latest posts.
        .onChange(of: model.discoverVisible) { _ in feedOrder = [] }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.didBecomeActiveNotification)) { _ in feedOrder = [] }
    }
    private var header: some View {
        HStack(spacing: 12) {
            Image("MarketLogo").resizable().scaledToFit().frame(width: 44, height: 44).accessibilityHidden(true)
            // Takes the room first; no globe (FR/EN already says it), same as Android (owner, 2026-12-22).
            SXMBrandTitle().layoutPriority(1).padding(.trailing, 8)
            Spacer(minLength: 0)
            HStack(spacing: 2) {
                languageButton("FR", french: true)
                languageButton("EN", french: false)
            }.padding(3).background(RoundedRectangle(cornerRadius: 14).fill(sea.opacity(0.12)))
            Button { model.alerts() } label: { Image(systemName: "bell").frame(width: 36, height: 44) }
                .accessibilityLabel(fr ? "Notifications" : "Notifications")
        }.padding(.horizontal, 20)
    }
    private func languageButton(_ label: String, french: Bool) -> some View {
        Button {
            guard model.french != french else { return }
            model.french = french
            model.languageChanged(french)
        } label: {
            Text(label).font(.caption.weight(.bold))
                .foregroundColor(model.french == french ? .white : ink)
                .frame(width: 37, height: 34)
                .background(RoundedRectangle(cornerRadius: 11).fill(model.french == french ? sea : .clear))
        }.accessibilityAddTraits(model.french == french ? .isSelected : [])
    }
    private var spotlight: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Text(fr ? "LE MARCHÉ LOCAL · SXM" : "THE LOCAL MARKET · SXM")
                    .font(.system(size: 10, weight: .heavy)).tracking(1.2).foregroundColor(.white.opacity(0.8))
                Text(fr ? "Deux côtés. Un marché." : "Two sides. One market.")
                    .font(.system(size: 19, weight: .bold, design: .rounded)).foregroundColor(.white)
                Text(fr ? "Achetez et vendez sur toute l'île" : "Buy and sell across the island")
                    .font(.caption).foregroundColor(.white.opacity(0.9))
            }
            Spacer(minLength: 0)
            Button { model.post() } label: {
                Image(systemName: "arrow.up.right").font(.title3.weight(.bold))
                    .frame(width: 42, height: 42).background(Circle().fill(.white))
            }.accessibilityLabel(fr ? "Publier" : "Post")
        }
        .padding(18)
        .background(RoundedRectangle(cornerRadius: 20).fill(
            LinearGradient(colors: [sea, ink], startPoint: .topLeading, endPoint: .bottomTrailing)))
        .padding(.horizontal, 20)
    }
    private var search: some View {
        HStack(spacing: 10) {
            HStack {
                Image(systemName: "magnifyingglass").foregroundColor(sea)
                TextField(fr ? "Que cherchez-vous ?" : "What are you looking for?", text: $query)
                    .submitLabel(.search)
                if !query.isEmpty {
                    Button { query = "" } label: { Image(systemName: "xmark.circle.fill") }
                        .accessibilityLabel(fr ? "Effacer la recherche" : "Clear search")
                }
            }.padding(14).background(RoundedRectangle(cornerRadius: 16).fill(Color.white))
            Button { showFilters = true } label: {
                Image(systemName: "slider.horizontal.3").font(.title3).frame(width: 50, height: 50)
                    .foregroundColor(.white).background(RoundedRectangle(cornerRadius: 16).fill(sea))
            }.accessibilityLabel(fr ? "Filtres et catégories" : "Filters and categories")
        }.padding(.horizontal, 20)
    }
    private var shortcuts: some View {
        HStack(spacing: 0) {
            Button { showFilters = true } label: {
                VStack(spacing: 8) { Image(systemName: "square.grid.2x2").font(.title2); Text(fr ? "Tout" : "All").font(.caption) }
                    .frame(maxWidth: .infinity, minHeight: 64).foregroundColor(ink)
            }.accessibilityLabel(fr ? "Toutes les catégories" : "All categories")
            shortcut("voit", fr ? "Véhicules" : "Cars", "car")
            shortcut("immo", fr ? "Logements" : "Homes", "house")
            shortcut("elec", fr ? "Électronique" : "Electronics", "laptopcomputer")
            Button { showFilters = true } label: {
                VStack(spacing: 8) { Image(systemName: "square.grid.2x2").font(.title2); Text(fr ? "Plus" : "More").font(.caption) }
                    .frame(maxWidth: .infinity, minHeight: 64).foregroundColor(ink)
            }
        }.padding(.horizontal, 16)
    }
    private var locationPicker: some View {
        Menu {
            Button(fr ? "Toute l'île" : "Whole island") { side = nil; area = nil }
            locationSide(fr ? "Côté français" : "French side", sideCode: "fr", areas: SXMAreas.french)
            locationSide(fr ? "Côté hollandais" : "Dutch side", sideCode: "nl", areas: SXMAreas.dutch)
        } label: {
            HStack(spacing: 12) {
                Image(systemName: "mappin.and.ellipse").font(.title2).foregroundColor(sea)
                VStack(alignment: .leading, spacing: 2) {
                    Text(fr ? "OÙ CHERCHER ?" : "WHERE TO SEARCH?")
                        .font(.system(size: 10, weight: .heavy)).tracking(1.2).foregroundColor(sea)
                    Text(area ?? (side == "fr" ? (fr ? "Côté français" : "French side") : side == "nl" ? (fr ? "Côté hollandais" : "Dutch side") : (fr ? "Toute l'île" : "Whole island")))
                        .font(.subheadline.weight(.bold)).foregroundColor(ink)
                }
                Spacer()
                Text(fr ? "CHOISIR" : "EXPLORE")
                    .font(.system(size: 10, weight: .bold)).foregroundColor(sea)
                Image(systemName: "chevron.down").font(.caption.weight(.bold)).foregroundColor(sea)
            }
            .padding(14)
            .background(RoundedRectangle(cornerRadius: 17).fill(.white))
            .overlay(RoundedRectangle(cornerRadius: 17).stroke(sea.opacity(0.22)))
        }.padding(.horizontal, 20)
    }
    private func locationSide(_ label: String, sideCode: String, areas: [String]) -> some View {
        Menu {
            Button(fr ? "Tous les quartiers" : "All areas") { side = sideCode; area = nil }
            ForEach(areas, id: \.self) { district in
                Button(district) { side = sideCode; area = district }
            }
        } label: { Label(label, systemImage: sideCode == "fr" ? "f.circle" : "n.circle") }
    }
    /// Chips for the subcategories that have listings in the picked category, with their count.
    @ViewBuilder private func subcategoryChips(_ picked: String) -> some View {
        let options = subcategoryOptions(picked)
        if !options.isEmpty {
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    subcategoryChip(fr ? "Tout" : "All", selected: subcategory == nil) { subcategory = nil }
                    ForEach(options) { option in
                        subcategoryChip(option.name + " · " + String(option.count), selected: subcategory == option.id) {
                            subcategory = subcategory == option.id ? nil : option.id
                        }
                    }
                }.padding(.horizontal, 20)
            }
            .accessibilityLabel(fr ? "Sous-catégories" : "Subcategories")
        }
    }
    private func subcategoryOptions(_ picked: String) -> [SXMSubcategoryChoice] {
        _ = model.catalogRevision
        var counts: [String: Int] = [:]
        for l in model.listings where l.category == picked {
            if let sub = l.subcategory { counts[sub, default: 0] += 1 }
        }
        var out: [SXMSubcategoryChoice] = []
        for choice in model.subcategories(picked) {
            if let n = counts[choice.id], n > 0 {
                out.append(SXMSubcategoryChoice(id: choice.id, name: choice.name, count: n))
            }
        }
        return out
    }
    private func subcategoryChip(_ title: String, selected: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.subheadline.weight(.semibold))
                .lineLimit(1)
                .foregroundColor(selected ? Color.white : ink)
                .padding(.horizontal, 14)
                .frame(minHeight: 40)
                .background(Capsule().fill(selected ? sea : Color.white))
                .overlay(Capsule().stroke(selected ? sea : ink.opacity(0.15), lineWidth: 1))
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
    private func shortcut(_ id: String, _ title: String, _ symbol: String) -> some View {
        Button { category = category == id ? nil : id } label: {
            VStack(spacing: 8) { Image(systemName: symbol).font(.title2); Text(title).font(.caption) }
                .frame(maxWidth: .infinity, minHeight: 64).foregroundColor(category == id ? sea : ink)
                .background(RoundedRectangle(cornerRadius: 12).fill(category == id ? sea.opacity(0.09) : Color.clear))
        }.accessibilityAddTraits(category == id ? .isSelected : [])
    }
    private var filters: some View {
        NavigationView {
            Form {
                Section(header: Text(fr ? "Secteur" : "Area")) {
                    Picker(fr ? "Côté de l’île" : "Island side", selection: Binding(
                        get: { side }, set: { side = $0; area = nil })) {
                        Text(fr ? "Toute l’île" : "Whole island").tag(String?.none)
                        Text("Saint-Martin").tag(String?.some("fr"))
                        Text("Sint Maarten").tag(String?.some("nl"))
                    }
                    if let side = side {
                        Picker(fr ? "Quartier" : "District", selection: $area) {
                            Text(fr ? "Tous les quartiers" : "All areas").tag(String?.none)
                            ForEach(side == "fr" ? SXMAreas.french : SXMAreas.dutch, id: \.self) { district in
                                Text(district).tag(String?.some(district))
                            }
                        }
                    }
                }
                Section(header: Text(fr ? "Catégorie" : "Category")) {
                    Picker(fr ? "Catégorie" : "Category", selection: $category) {
                        Text(fr ? "Toutes les catégories" : "All categories").tag(String?.none)
                        ForEach(SXMCategories.sorted(french: fr), id: \.id) { c in Text(fr ? c.fr : c.en).tag(String?.some(c.id)) }
                    }.pickerStyle(.inline).labelsHidden()
                }
                Button(fr ? "Tout effacer" : "Clear all") { category = nil; side = nil; area = nil; query = "" }
            }
            .navigationTitle(fr ? "Affiner la recherche" : "Refine your search")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button(fr ? "Afficher" : "Show results") { showFilters = false } } }
        }.accentColor(sea)
    }
}

struct SXMListingGrid: View {
    let listings: [SXMListing]
    @ObservedObject var model: SXMBrowseModel
    var sponsoredRevision: Int? = nil
    /// Home feed business cards: seller id -> listing count, shown as "See all N cars".
    var businessCounts: [String: Int] = [:]
    @Environment(\.sizeCategory) private var sizeCategory
    @Environment(\.horizontalSizeClass) private var widthClass
    /// iPad: 4 cards per row, so the first blocks wait for 4 posts (a full row) instead of 2.
    private var wide: Bool { widthClass == .regular }
    private var firstRow: Int { wide ? 4 : 2 }
    private var columns: [GridItem] {
        let largeText = sizeCategory.isAccessibilityCategory
        if wide { return Array(repeating: GridItem(.flexible(), spacing: 14), count: largeText ? 2 : 4) }
        return [GridItem(.adaptive(minimum: largeText ? 280 : 130), spacing: 14)]
    }
    /// Order (owner, 2026-12-03, same as the website): 2 posts, the Google ad, 2 posts, the
    /// sponsor box (Majesty), then small banners after post 8 and post 20, restaurant after 16.
    var body: some View {
        VStack(spacing: 20) {
            listingRows(Array(listings.prefix(firstRow)))
            // Saved already has the pinned bottom banner (bottomAd): one Google ad per screen.
            if listings.count > firstRow && model.adsAllowed && !model.showingSaved {
                SXMInlineAdSection(french: model.french, unit: SXMAdUnit.homeFeedRect)
            }
            if listings.count > firstRow {
                listingRows(Array(listings.prefix(firstRow * 2).dropFirst(firstRow)))
            }
            if sponsoredRevision != nil, !model.showingSaved && model.discoverVisible {
                SXMSponsoredSection(origin: model.sponsoredOrigin, placement: "feed", french: model.french)
            }
            if listings.count > firstRow * 2 {
                ForEach(segmentStarts, id: \.self) { start in
                    listingRows(Array(listings[start..<segmentEnd(start)]))
                    if segmentEnd(start) < listings.count {
                        block(after: segmentEnd(start))
                    }
                }
            }
        }.padding(.horizontal, 16)
    }

    /// Posts drawn before each block after post 4: small banners after 8 and 20, restaurant after 16
    /// (owner, 2026-12-03) and, since 2026-12-14, a small banner after every page of 12, where the
    /// "show more" button used to be. Only on Discover-style lists (sponsoredRevision set).
    private func isBreak(_ posts: Int) -> Bool {
        if sponsoredRevision == nil { return false }
        if posts == 8 || posts == 16 || posts == 20 { return true }
        return posts % SXMBrowseView.feedPage == 0
    }
    private var segmentStarts: [Int] {
        var starts = [firstRow * 2]
        var posts = firstRow * 2 + 1
        while posts < listings.count {
            if isBreak(posts) { starts.append(posts) }
            posts += 1
        }
        return starts
    }
    private func segmentEnd(_ start: Int) -> Int {
        var posts = start + 1
        while posts < listings.count && !isBreak(posts) { posts += 1 }
        return min(posts, listings.count)
    }
    @ViewBuilder
    private func block(after posts: Int) -> some View {
        if posts == 16 {
            if !model.showingSaved && model.discoverVisible {
                SXMSponsoredSection(origin: model.sponsoredOrigin, placement: "restaurant", french: model.french)
            }
        } else if model.adsAllowed && !model.showingSaved && model.discoverVisible {
            // After post 8 a big 300x250 box, which pays better than a strip (owner, 2026-12-27).
            if posts == 8 {
                SXMInlineAdSection(french: model.french, unit: SXMAdUnit.homeFeedRect)
            } else {
                SXMInlineAdSection(french: model.french, maxHeight: 60, unit: SXMAdUnit.homeFeedSmall)
            }
        }
    }

    /// Website businessMoreHTML: business name, then "See all 8 cars", opening the business page.
    private func seeAllButton(_ l: SXMListing, seller: String, count: Int) -> some View {
        let fr = model.french
        let word: String
        if l.category == "locvoit" {
            word = fr ? "voitures" : "cars"
        } else if l.category == "immo" {
            word = fr ? "biens" : "properties"
        } else if l.subcategory == "dealer-inventory" {
            word = fr ? "véhicules" : "vehicles"
        } else {
            word = fr ? "annonces" : "listings"
        }
        let action = fr ? "Voir les " + String(count) + " " + word : "See all " + String(count) + " " + word
        let name = l.sellerName ?? ""
        return Button { model.business(seller) } label: {
            VStack(spacing: 1) {
                if !name.isEmpty { Text(name).font(.caption).lineLimit(1) }
                Text(action + " ›").font(.subheadline.weight(.bold))
            }
            .foregroundColor(Color(red: 10.0 / 255, green: 90.0 / 255, blue: 102.0 / 255))
            .frame(maxWidth: .infinity, minHeight: 44).padding(.horizontal, 8).padding(.vertical, 4)
            .background(RoundedRectangle(cornerRadius: 12).fill(Color(red: 227.0 / 255, green: 241.0 / 255, blue: 242.0 / 255)))
            .overlay(RoundedRectangle(cornerRadius: 12).stroke(sea, lineWidth: 1.5))
        }
        .buttonStyle(.plain)
    }
    private func listingRows(_ rows: [SXMListing]) -> some View {
        LazyVGrid(columns: columns, spacing: 16) {
            ForEach(rows) { l in
                VStack(spacing: 6) {
                    let link = NavigationLink(destination: SXMListingDetail(listing: l, model: model)) {
                        SXMListingCard(listing: l, french: model.french, logo: l.sellerId.flatMap { model.brandLogos[$0] })
                    }
                    .buttonStyle(.plain)
                    if let seller = l.sellerId, let count = businessCounts[seller] {
                        // Full card height: squeezed by the button, the square photo would shrink.
                        link.fixedSize(horizontal: false, vertical: true)
                        seeAllButton(l, seller: seller, count: count)
                    } else {
                        link
                    }
                }
                .transition(.opacity)
                .overlay(alignment: .topTrailing) {
                    Button { model.toggleSaved(l) } label: {
                        Image(systemName: model.isSaved(l) ? "heart.fill" : "heart")
                            .font(.system(size: 19, weight: .medium)).foregroundColor(sea)
                            .frame(width: 34, height: 34).background(Circle().fill(Color.white))
                            .frame(width: 44, height: 44).contentShape(Rectangle())
                    }.buttonStyle(.plain).padding(8)
                        .accessibilityLabel(model.french ? (model.isSaved(l) ? "Retirer des favoris" : "Enregistrer") : (model.isSaved(l) ? "Remove from saved" : "Save listing"))
                }
            }
        }
    }
}

/// Invisible line under the last drawn post: once it comes within about a screen of view,
/// the next page of posts is drawn. Fires once; the caller gives it a new id per page.
private struct SXMLoadMoreTrigger: View {
    let action: () -> Void
    @State private var fired = false

    var body: some View {
        GeometryReader { geo in
            Color.clear.preference(key: SXMTriggerTop.self, value: geo.frame(in: .global).minY)
        }
        .frame(height: 1)
        .onPreferenceChange(SXMTriggerTop.self) { top in
            if fired { return }
            if top < UIScreen.main.bounds.height + 900 {
                fired = true
                action()
            }
        }
    }
}

private struct SXMTriggerTop: PreferenceKey {
    static let defaultValue: CGFloat = .infinity
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) {
        value = min(value, nextValue())
    }
}

private struct SXMSponsoredSection: View {
    let origin: URL
    let placement: String
    let french: Bool
    @State private var height: CGFloat = 0
    @State private var onscreen = false
    // scenePhase does not update in this UIKit-hosted screen; read the app state directly.
    @State private var appActive = UIApplication.shared.applicationState == .active

    var body: some View {
        SXMSponsoredWebView(origin: origin, placement: placement, french: french,
                            visible: onscreen && appActive, height: $height)
            .frame(height: max(1, height))
            .accessibilityHidden(height == 0)
            .background {
                GeometryReader { geometry in
                    let frame = geometry.frame(in: .global)
                    Color.clear
                        .onAppear { updateVisibility(frame) }
                        .onChange(of: frame) { updateVisibility($0) }
                }
            }
            .onReceive(NotificationCenter.default.publisher(for: UIApplication.didBecomeActiveNotification)) { _ in appActive = true }
            .onReceive(NotificationCenter.default.publisher(for: UIApplication.willResignActiveNotification)) { _ in appActive = false }
    }

    private func updateVisibility(_ frame: CGRect) {
        let overlap = frame.intersection(UIScreen.main.bounds.inset(by: UIEdgeInsets(top: 24, left: 0, bottom: 54, right: 0)))
        onscreen = !overlap.isNull && overlap.height >= frame.height / 2
    }
}

private struct SXMSponsoredWebView: UIViewRepresentable {
    let origin: URL
    let placement: String
    let french: Bool
    let visible: Bool
    @Binding var height: CGFloat

    func makeCoordinator() -> Coordinator { Coordinator(height: $height) }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.userContentController.add(context.coordinator, name: "sponsoredHeight")
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.isOpaque = false
        view.backgroundColor = .clear
        view.scrollView.isScrollEnabled = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {
        let coordinator = context.coordinator
        var url = URLComponents(url: origin, resolvingAgainstBaseURL: false)
        url?.path = "/native-sponsored.html"
        url?.queryItems = [URLQueryItem(name: "placement", value: placement),
                           URLQueryItem(name: "lang", value: french ? "fr" : "en")]
        if let request = url?.url, request != coordinator.url {
            coordinator.url = request
            coordinator.visible = visible
            view.load(URLRequest(url: request, cachePolicy: .reloadRevalidatingCacheData))
        } else if coordinator.visible != visible {
            coordinator.visible = visible
            coordinator.syncVisibility(view)
        }
    }

    static func dismantleUIView(_ view: WKWebView, coordinator: Coordinator) {
        view.configuration.userContentController.removeScriptMessageHandler(forName: "sponsoredHeight")
        view.stopLoading()
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        var url: URL?
        var visible = false
        let height: Binding<CGFloat>

        init(height: Binding<CGFloat>) { self.height = height }

        func syncVisibility(_ view: WKWebView) {
            view.evaluateJavaScript("window.setSponsoredVisibility?.(\(visible ? "true" : "false"))", completionHandler: nil)
        }

        func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) {
            syncVisibility(view)
        }

        func webView(_ view: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                     for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if action.navigationType == .linkActivated, let destination = action.request.url,
               destination.scheme == "https" || destination.scheme == "http" {
                UIApplication.shared.open(destination)
            }
            return nil
        }

        func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if let destination = action.request.url, action.navigationType == .linkActivated,
               destination.scheme == "https" || destination.scheme == "http" {
                UIApplication.shared.open(destination)
                decisionHandler(.cancel)
                return
            }
            decisionHandler(action.request.url == url ? .allow : .cancel)
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.frameInfo.isMainFrame, message.frameInfo.request.url == url,
                  let raw = message.body as? NSNumber, (0...1200).contains(raw.doubleValue) else { return }
            height.wrappedValue = CGFloat(raw.doubleValue)
        }

        func webView(_ view: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            if (error as NSError).code != NSURLErrorCancelled { height.wrappedValue = 0 }
        }
    }
}

/// One clearly labelled native banner between listing rows. It never loads
/// without consent and the label appears only after an actual ad loads.
/// Google's documented SwiftUI pattern: the banner view has its full ad size before the request goes out.
/// The old layout kept it 1 pt tall until an ad arrived, and Google answered "No ad to show" /
/// "Invalid ad width or height" to every iOS banner request.
enum SXMAdSlot {
    static func size(width: CGFloat, maxHeight: Int) -> AdSize {
        if maxHeight >= 250 && width >= 300 { return AdSizeMediumRectangle }
        return currentOrientationAnchoredAdaptiveBanner(width: width)
    }
}

/// One clearly labelled banner block inside a page. Its space is reserved while Google answers;
/// it collapses for good if no ad comes (no timer retry, so the page never jumps while scrolling).
struct SXMInlineAdSection: View {
    let french: Bool
    var maxHeight: Int = 300
    var unit: String? = nil
    var heightChanged: ((CGFloat) -> Void)? = nil
    @State private var loaded = false
    @State private var failed = false

    var body: some View {
        // Pages put this block inside 20 pt margins (Profile: 90% wide) and it pads 12 pt itself.
        let screen = UIScreen.main.bounds.width
        let width = min(screen - 64, screen * 0.9 - 28, 436).rounded()
        let size = SXMAdSlot.size(width: width, maxHeight: maxHeight)
        let slot = size.size.height
        Group {
            if width < SXMAdReport.minimumWidth {
                Color.clear.frame(height: 1)
            } else {
                VStack(spacing: 0) {
                    // Google and its partners had no ad: our own sponsor card stands in while the banner
                    // below stays hidden and asks again every 60 s (owner, 2026-12-19 / 2026-12-20).
                    if failed { SXMBackupAd(french: french) }
                    VStack(spacing: 8) {
                        Text(french ? "PUBLICITÉ" : "ADVERTISEMENT")
                            .font(.system(size: 10, weight: .bold)).tracking(1.2)
                            .foregroundColor(sea)
                            .opacity(loaded ? 1 : 0)
                        SXMInlineAdBanner(size: size, unit: unit, onLoad: { loaded = true; failed = false }, onFailure: { failed = true })
                            .frame(width: size.size.width, height: slot)
                    }
                    .padding(12)
                    .frame(maxWidth: .infinity)
                    .background(loaded ? Color.white : Color.clear)
                    .clipShape(RoundedRectangle(cornerRadius: 16))
                    .frame(height: failed ? 0 : nil)
                    .clipped()
                    .opacity(failed ? 0 : 1)
                }
            }
        }
        .onAppear { heightChanged?(slot + 48) }
        .onChange(of: failed) { gone in heightChanged?(gone ? SXMBackupAd.height + 24 : slot + 48) }
        .accessibilityElement(children: .contain)
    }
}

/// Slim banner pinned to the bottom of the native Saved, Post and Messages screens.
/// Full banner height from the start (Google's pattern); hidden while the keyboard is up; our sponsor card while Google has no ad.
struct SXMBottomAd: View {
    let french: Bool
    @State private var loaded = false
    @State private var failed = false
    @State private var keyboardUp = false
    var body: some View {
        let size = currentOrientationAnchoredAdaptiveBanner(width: UIScreen.main.bounds.width)
        let hidden = keyboardUp || failed
        VStack(spacing: 0) {
            if failed {
                SXMBackupAd(french: french)
                    .padding(.horizontal, 12)
                    .background(Color(.systemBackground))
                    .frame(height: keyboardUp ? 0 : SXMBackupAd.height)
                    .clipped()
            }
            // Stays in place while the card shows, so it can ask Google again every 60 s.
            SXMInlineAdBanner(size: size, unit: SXMAdUnit.bottomBar, onLoad: { loaded = true; failed = false }, onFailure: { failed = true })
                .frame(width: size.size.width, height: size.size.height)
                .background(loaded ? Color.white : Color.clear)
                .frame(height: hidden ? 0 : size.size.height)
                .clipped()
        }
        .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillShowNotification)) { _ in keyboardUp = true }
        .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillHideNotification)) { _ in keyboardUp = false }
    }
}

/// Our own sponsor card (native-sponsored.html?placement=backup, flyers from ads/popups/) shown
/// where Google had no ad. Fixed height so pages can reserve the space.
struct SXMBackupAd: View {
    static let height: CGFloat = 76
    static let origin = URL(string: "https://buyselltradesxm.com")!
    let french: Bool
    var body: some View {
        SXMSponsoredSection(origin: SXMBackupAd.origin, placement: "backup", french: french)
            .frame(height: SXMBackupAd.height)
    }
}

extension View {
    /// Adds the bottom banner when ads are allowed (UMP consent, not Pro).
    func bottomAd(_ allowed: Bool, french: Bool) -> some View {
        safeAreaInset(edge: .bottom, spacing: 0) { if allowed { SXMBottomAd(french: french) } }
    }
    /// Banner above Post and Messages (owner, 2026-12-18); collapses when Google sends no ad.
    func topAd(_ allowed: Bool, french: Bool) -> some View {
        safeAreaInset(edge: .top, spacing: 0) {
            if allowed {
                SXMInlineAdSection(french: french, maxHeight: 60, unit: SXMAdReport.bannerUnitID)
                    .padding(.horizontal, 20)
                    .background(Color(.systemBackground))
            }
        }
    }
}

private struct SXMInlineAdBanner: UIViewRepresentable {
    let size: AdSize
    var unit: String? = nil
    let onLoad: () -> Void
    let onFailure: () -> Void

    func makeUIView(context: Context) -> BannerView {
        let banner = BannerView(adSize: size)
        #if DEBUG
        banner.adUnitID = "ca-app-pub-3940256099942544/2435281174"
        #else
        banner.adUnitID = unit ?? SXMAdReport.bannerUnitID
        #endif
        banner.rootViewController = UIApplication.shared.connectedScenes
            .compactMap { ($0 as? UIWindowScene)?.keyWindow?.rootViewController }.first
        banner.delegate = context.coordinator
        // Only built when model.adsAllowed, which native-admob.js sets from UMP canRequestAds and Pro status;
        // the App target cannot import GoogleUserMessagingPlatform itself (it comes in through the AdMob plugin only).
        // Requested on the next run loop, once SwiftUI has put the banner in the window at its full size.
        DispatchQueue.main.async { banner.load(Request()) }
        return banner
    }

    func updateUIView(_ banner: BannerView, context: Context) {}
    func makeCoordinator() -> Coordinator { Coordinator(width: size.size.width, onLoad: onLoad, onFailure: onFailure) }

    final class Coordinator: NSObject, BannerViewDelegate {
        let width: CGFloat
        let onLoad: () -> Void
        let onFailure: () -> Void
        init(width: CGFloat, onLoad: @escaping () -> Void, onFailure: @escaping () -> Void) {
            self.width = width; self.onLoad = onLoad; self.onFailure = onFailure
        }
        private var hasAd = false
        func bannerViewDidReceiveAd(_ bannerView: BannerView) {
            hasAd = true
            DispatchQueue.main.async { self.onLoad() }
        }
        func bannerView(_ bannerView: BannerView, didFailToReceiveAdWithError error: Error) {
            SXMAdReport.bannerFailed(error, width: width)
            // A refresh that finds nothing keeps the ad already on screen: leave it there.
            if hasAd { return }
            DispatchQueue.main.async { self.onFailure() }
            retryLater(bannerView)
        }
        /// Asks Google and its partners again in 60 s, only while the banner is in a window and the app
        /// is in front; stops when the banner is gone (owner, 2026-12-20).
        private func retryLater(_ banner: BannerView) {
            DispatchQueue.main.asyncAfter(deadline: .now() + 60) { [weak self, weak banner] in
                guard let self = self, let banner = banner, !self.hasAd else { return }
                let active = UIApplication.shared.applicationState == .active
                if banner.window == nil || !active {
                    self.retryLater(banner)
                    return
                }
                banner.load(Request())
            }
        }
    }
}

/// Sends Google's reason for an empty native banner to the admin error log (same RPC as telemetry.js),
/// once per distinct reason per app launch, so a low match rate in AdMob can be explained.
/// One AdMob banner unit per section, so AdMob reports show what each part of the app earns.
enum SXMAdUnit {
    static let homeTop = "ca-app-pub-7816106453580174/2780957331"
    static let homeFeedSmall = "ca-app-pub-7816106453580174/6707372861"
    static let homeFeedRect = "ca-app-pub-7816106453580174/3978809737"
    static let homeBottom = "ca-app-pub-7816106453580174/1352646393"
    static let photoViewer = "ca-app-pub-7816106453580174/4081209526"
    static let profile = "ca-app-pub-7816106453580174/6472790337"
    static let bottomBar = "ca-app-pub-7816106453580174/1455046181"
}

enum SXMAdReport {
    /// Narrower banners are not requested: Google fills almost none of them.
    static let minimumWidth: CGFloat = 200
    /// Release banner unit; native-admob.js sends the one from ads-config.js at launch ("SXM iOS Banner 2" by default).
    static var bannerUnitID = "ca-app-pub-7816106453580174/5624573094"
    private static var sent = Set<String>()

    static func bannerFailed(_ error: Error, width: CGFloat) {
        let ns = error as NSError
        let text = "AdMob ios native banner failed: code \(ns.code) " + ns.localizedDescription
        var message = String(text.prefix(160)) + " (width \(Int(width)))"
        // Which ad sources Google asked and why each one passed (AdMob Network, Magnite, OpenX...).
        let info = ns.userInfo.values.compactMap { $0 as? ResponseInfo }.first
        let sources = info?.adNetworkInfoArray ?? []
        var details: [String] = []
        for source in sources {
            let sourceError = source.error as NSError?
            let reason = sourceError == nil ? "ok" : "code \(sourceError!.code)"
            details.append((source.adSourceName ?? "?") + " " + reason)
        }
        if !details.isEmpty { message += " [" + details.joined(separator: "; ") + "]" }
        let final = String(message.prefix(480))
        DispatchQueue.main.async { send(final) }
    }

    private static func send(_ message: String) {
        guard !sent.contains(message) else { return }
        sent.insert(message)
        guard let url = URL(string: SXMBrowseModel.supabaseURL + "/rest/v1/rpc/log_client_error") else { return }
        var entry: [String: Any] = [:]
        entry["message"] = message
        entry["source"] = "ios/SXMBrowseView.swift"
        entry["page"] = "native"
        entry["surface"] = "ios"
        guard let body = try? JSONSerialization.data(withJSONObject: ["p": entry]) else { return }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.httpBody = body
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(SXMBrowseModel.anonKey, forHTTPHeaderField: "apikey")
        request.setValue("Bearer " + SXMBrowseModel.anonKey, forHTTPHeaderField: "Authorization")
        URLSession.shared.dataTask(with: request).resume()
    }
}

struct SXMListingCard: View {
    let listing: SXMListing
    let french: Bool
    var logo: URL? = nil
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Color.clear.aspectRatio(1, contentMode: .fit)
                .overlay(SXMRemoteImage(url: listing.thumbURL, fill: true))
                .overlay(alignment: .topLeading) { badges }
                .overlay(alignment: .bottomLeading) {
                    if let logo = logo {
                        SXMRemoteImage(url: logo, fill: true).frame(width: 34, height: 34).clipShape(Circle())
                            .overlay(Circle().stroke(Color.white, lineWidth: 2)).padding(8)
                    }
                }
                .clipped()
                // Always the full card width: a tight grid row must not shrink the square photo.
                .fixedSize(horizontal: false, vertical: true)
            VStack(alignment: .leading, spacing: 8) {
                Text(listing.displayTitle(french: french)).font(.headline.weight(.semibold)).foregroundColor(ink).lineLimit(2)
                if let price = listing.priceLabel {
                    Text(price + (listing.category == "locvoit" ? (french ? " / jour" : " / day") : ""))
                        .font(.title2.weight(.bold)).foregroundColor(sea)
                } else {
                    Text(french ? "Prix sur demande" : "Price on Request")
                        .font(.subheadline.weight(.semibold)).foregroundColor(sea)
                }
                if let weekly = listing.weeklyRateLabel(french: french) { Text(weekly).font(.caption).foregroundColor(sea) }
                // Pushes the location badge and the date to the bottom, so cards in a row line up.
                Spacer(minLength: 0)
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Image(systemName: "mappin.circle.fill").foregroundColor(sea)
                    Text(placeText).foregroundColor(ink).fixedSize(horizontal: false, vertical: true)
                }
                .font(.caption).padding(.horizontal, 10).padding(.vertical, 7)
                .background(RoundedRectangle(cornerRadius: 10).fill(Self.placeTint))
                footer
            }
            .padding(12).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
        .frame(maxHeight: .infinity, alignment: .top)
        .background(Color.white).clipShape(RoundedRectangle(cornerRadius: 18))
        .shadow(color: ink.opacity(0.08), radius: 3, x: 0, y: 2)
        .accessibilityElement(children: .combine)
    }
    // Website badge colour #EAF4F5.
    private static let placeTint = Color(red: 234.0 / 255, green: 244.0 / 255, blue: 245.0 / 255)
    /// "Grand Case · French side".
    private var placeText: String {
        let sideName: String
        if listing.side == "nl" {
            sideName = french ? "Côté hollandais" : "Dutch side"
        } else {
            sideName = french ? "Côté français" : "French side"
        }
        let area = listing.area ?? ""
        return area.isEmpty ? sideName : area + " · " + sideName
    }
    /// "3 days ago · [camera] 8": the camera symbol instead of an emoji, like the website.
    private var footer: some View {
        let count = listing.photos?.count ?? 0
        let ago = SXMListing.ago(listing.createdAt, french: french)
        return HStack(spacing: 5) {
            Text(ago)
            if count > 0 {
                Text("·")
                Image(systemName: "camera")
                Text(String(count))
            }
        }
        .font(.caption).foregroundColor(ink.opacity(0.55)).lineLimit(1)
        .accessibilityLabel(count > 0 ? ago + ", " + String(count) + " photos" : ago)
    }
    private var badges: some View {
        HStack(spacing: 4) {
            if listing.isWanted == true { badge(french ? "Recherche" : "Wanted", Color(red: 0.85, green: 0.47, blue: 0.02)) }
            if listing.isBoosted == true { badge(french ? "Sponsorisé" : "Sponsored", Color(red: 0.85, green: 0.47, blue: 0.02)) }
            if listing.isPro == true { badge("Pro", sea) }
        }.padding(8)
    }
    private func badge(_ text: String, _ color: Color) -> some View {
        Text(text).font(.caption2.weight(.bold)).foregroundColor(.white)
            .padding(.horizontal, 7).padding(.vertical, 3)
            .background(Capsule().fill(color))
    }
}

struct SXMRemoteImage: View {
    let url: URL?
    var fill = true

    var body: some View {
        AsyncImage(url: url, transaction: Transaction(animation: .easeIn(duration: 0.2))) { phase in
            switch phase {
            case .success(let image):
                image.resizable().aspectRatio(contentMode: fill ? .fill : .fit)
            case .failure:
                placeholder(symbol: "photo")
            default:
                placeholder(symbol: nil)
            }
        }
    }

    private func placeholder(symbol: String?) -> some View {
        ZStack {
            ink.opacity(0.06)
            if let symbol = symbol { Image(systemName: symbol).foregroundColor(ink.opacity(0.3)) } else { ProgressView() }
        }
    }
}

/// All loaded listings of one seller, opened from the seller card.
struct SXMSellerListings: View {
    let sellerId: String
    let name: String
    @ObservedObject var model: SXMBrowseModel

    var body: some View {
        let rows = model.listings.filter { $0.sellerId == sellerId }
        ScrollView {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 150), spacing: 14)], spacing: 24) {
                ForEach(rows) { l in
                    NavigationLink(destination: SXMListingDetail(listing: l, model: model)) {
                        SXMListingCard(listing: l, french: model.french, logo: l.sellerId.flatMap { model.brandLogos[$0] })
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding()
        }
        .background(paper.ignoresSafeArea())
        .navigationTitle(name)
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct SXMSellerTrust {
    var stars = 0
    var trusted = false

    static func load(_ sellerId: String?) async -> SXMSellerTrust {
        var result = SXMSellerTrust()
        guard let sellerId = sellerId,
              let url = URL(string: SXMBrowseModel.supabaseURL + "/rest/v1/rpc/seller_trust") else { return result }
        var request = URLRequest(url: url, timeoutInterval: 15)
        request.httpMethod = "POST"
        request.setValue(SXMBrowseModel.anonKey, forHTTPHeaderField: "apikey")
        request.setValue("Bearer " + SXMBrowseModel.anonKey, forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let body: [String: Any] = ["p_ids": [sellerId]]
        request.httpBody = try? JSONSerialization.data(withJSONObject: body)
        guard let (data, _) = try? await URLSession.shared.data(for: request),
              let rows = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]],
              let row = rows.first else { return result }
        let stars = row["stars"] as? Int ?? 0
        result.stars = min(max(stars, 0), 5)
        result.trusted = row["trusted"] as? Bool ?? false
        return result
    }
}

struct SXMListingDetail: View {
    let listing: SXMListing
    @ObservedObject var model: SXMBrowseModel
    @State private var page = 0
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var zoomed: URL?
    @State private var sharing = false
    @State private var region: MKCoordinateRegion?
    @State private var following: Bool? = false
    @State private var followBusy = false
    @State private var followNote = ""
    /// Stars and "Trusted seller", set by the admin (seller_trust). Nothing is shown until judged.
    @State private var trust = SXMSellerTrust()
    @State private var descriptionOpen = false
    /// Learned from the signed-in web session (follow bridge); the contact button waits for it.
    @State private var ownListing = false
    @State private var ownershipKnown = false

    private var fr: Bool { model.french }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                gallery
                VStack(alignment: .leading, spacing: 8) {
                    Text(listing.displayTitle(french: fr)).font(.title2.weight(.bold)).foregroundColor(ink)
                    if let price = listing.priceLabel {
                        Text(price + (listing.category == "locvoit" ? (fr ? " / jour" : " / day") : "")).font(.title3.weight(.heavy)).foregroundColor(sea)
                    } else {
                        // No price: say so in the price spot, like the cards and the website.
                        Text(fr ? "Prix sur demande" : "Price on Request").font(.title3.weight(.heavy)).foregroundColor(sea)
                    }
                    if let weekly = listing.weeklyRateLabel(french: fr) { Text(weekly).font(.subheadline).foregroundColor(sea) }
                    HStack(spacing: 6) {
                        Label(listing.place, systemImage: "mappin.and.ellipse")
                            .foregroundColor(Color(red: 185.0/255, green: 28.0/255, blue: 28.0/255))
                        if let cat = SXMCategories.name(listing.category, french: fr) { Text("· \(cat)") }
                    }
                    .font(.subheadline).foregroundColor(ink.opacity(0.7))
                    if let posted = listing.postedLabel(french: fr) {
                        Text(posted).font(.subheadline).foregroundColor(ink.opacity(0.7))
                    }
                }
                .padding(.horizontal)

                contactSection

                sellerSection
                keyInfoSection

                let specs = listing.vehicleSpecs(french: fr)
                if !specs.isEmpty {
                    VStack(alignment: .leading, spacing: 8) {
                        Text(fr ? "Détails véhicule" : "Vehicle details").font(.headline).foregroundColor(ink)
                        ForEach(specs) { spec in
                            HStack(alignment: .top, spacing: 12) {
                                Text(spec.label).foregroundColor(ink.opacity(0.65))
                                Spacer(minLength: 8)
                                Text(spec.value).fontWeight(.semibold).foregroundColor(ink).multilineTextAlignment(.trailing)
                            }
                            .font(.subheadline)
                        }
                    }
                    .padding(.horizontal)
                }

                descriptionSection

                if let region = region {
                    VStack(alignment: .leading, spacing: 6) {
                        Text(fr ? "Secteur" : "Area").font(.headline).foregroundColor(ink)
                        Map(coordinateRegion: .constant(region), annotationItems: [SXMPin(coordinate: region.center)]) { pin in
                            MapMarker(coordinate: pin.coordinate, tint: .red)
                        }
                        .frame(height: 200)
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                        .onTapGesture { openInMaps(region.center) }
                        Text(fr ? "Touchez la carte pour l'ouvrir dans Plans" : "Tap the map to open it in Maps")
                            .font(.caption).foregroundColor(ink.opacity(0.6))
                    }
                    .padding(.horizontal)
                }
                similar
            }
            .padding(.bottom, 24)
        }
        .background(paper.ignoresSafeArea())
        .task(id: listing.id) { await loadFollow() }
        .task(id: listing.id) { trust = await SXMSellerTrust.load(listing.sellerId) }
        .onAppear { model.detailsOpen += 1 }
        .onDisappear { model.detailsOpen = max(0, model.detailsOpen - 1); model.detailClosed() }
        // Pinned, so it shows while the buyer looks at the photos and reads the description,
        // not only after scrolling past the map. One Google ad on this screen.
        .bottomAd(model.adsAllowed, french: model.french)
        .navigationBarTitleDisplayMode(.inline)
        .navigationBarHidden(false)
        .toolbar {
            ToolbarItemGroup(placement: .navigationBarTrailing) {
                Button { model.toggleSaved(listing) } label: {
                    Image(systemName: model.isSaved(listing) ? "heart.fill" : "heart")
                }
                .accessibilityLabel(fr ? "Enregistrer" : "Save")
                Button { sharing = true } label: { Image(systemName: "square.and.arrow.up") }
                    .accessibilityLabel(fr ? "Partager" : "Share")
            }
        }
        .sheet(isPresented: $sharing) {
            SXMShareSheet(items: [listing.displayTitle(french: fr), model.shareURL(listing)])
        }
        .fullScreenCover(item: $zoomed) { url in
            SXMZoomView(urls: listing.photoURLs, page: listing.photoURLs.firstIndex(of: url) ?? 0,
                        title: listing.displayTitle(french: fr), price: listing.priceLabel,
                        french: fr, adsAllowed: model.adsAllowed)
        }
        .task { await locate() }
    }

    /// "You may also like": other live listings in the same category, closest first
    /// (same subcategory before the rest). Same rule as the website.
    private var similarListings: [SXMListing] {
        guard let cat = listing.category else { return [] }
        var sameSub: [SXMListing] = []
        var sameCat: [SXMListing] = []
        for l in model.listings {
            if l.id == listing.id { continue }
            if l.category != cat { continue }
            if listing.subcategory != nil && l.subcategory == listing.subcategory {
                sameSub.append(l)
            } else {
                sameCat.append(l)
            }
        }
        let ordered = sameSub + sameCat
        return Array(ordered.prefix(12))
    }

    @ViewBuilder
    private var similar: some View {
        let picks = similarListings
        if !picks.isEmpty {
            VStack(alignment: .leading, spacing: 12) {
                Divider()
                Text(fr ? "Ces annonces peuvent vous intéresser" : "You may also like")
                    .font(.title3.weight(.bold)).foregroundColor(ink)
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(alignment: .top, spacing: 14) {
                        ForEach(picks) { l in
                            NavigationLink(destination: SXMListingDetail(listing: l, model: model)) {
                                SXMListingCard(listing: l, french: fr, logo: l.sellerId.flatMap { model.brandLogos[$0] })
                                    .frame(width: 164)
                            }.buttonStyle(.plain)
                        }
                    }.padding(.horizontal, 16)
                }
            }
            .padding(.top, 14)
        }
    }

    private var gallery: some View {
        let urls = listing.photoURLs
        return TabView(selection: $page) {
            if urls.isEmpty {
                SXMRemoteImage(url: nil).tag(0)
            }
            ForEach(Array(urls.enumerated()), id: \.offset) { index, url in
                SXMRemoteImage(url: url, fill: false)
                    .background(Color.black)
                    .onTapGesture { zoomed = url }
                    .tag(index)
            }
        }
        .tabViewStyle(.page(indexDisplayMode: urls.count > 1 ? .always : .never))
        .frame(height: 340)
        .background(Color.black)
        .overlay {
            if urls.count > 1 {
                HStack {
                    galleryArrow("chevron.left", label: fr ? "Photo précédente" : "Previous photo", delta: -1, count: urls.count)
                    Spacer()
                    galleryArrow("chevron.right", label: fr ? "Photo suivante" : "Next photo", delta: 1, count: urls.count)
                }.padding(.horizontal, 12)
            }
        }
    }

    @ViewBuilder private var contactSection: some View {
        if ownListing {
            ownerPanel
            whatsappButtons(seller: false)
        } else if ownershipKnown {
            Button { model.contact(listing) } label: {
                Label(fr ? "Contacter le vendeur" : "Contact the seller", systemImage: "bubble.left.and.bubble.right.fill")
                    .font(.headline)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 14)
                    .foregroundColor(.white)
                    .background(RoundedRectangle(cornerRadius: 14).fill(sea))
            }
            .padding(.horizontal)
            whatsappButtons(seller: true)
        }
    }

    /// WhatsApp the seller (when they showed a number) and share the listing into a WhatsApp chat or group.
    @ViewBuilder private func whatsappButtons(seller: Bool) -> some View {
        let link = model.shareURL(listing).absoluteString
        let title = listing.displayTitle(french: fr)
        let hello = fr ? "Bonjour, votre annonce « \(title) » est-elle toujours disponible ? \(link)"
                       : "Hi, is your listing \"\(title)\" still available? \(link)"
        let green = Color(red: 37 / 255, green: 211 / 255, blue: 102 / 255)
        VStack(spacing: 10) {
            if seller, let number = SXMListing.whatsappNumber(listing.sellerPhone),
               let url = URL(string: "https://wa.me/\(number)?text=" + (hello.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? "")) {
                Link(destination: url) {
                    Label(fr ? "WhatsApp le vendeur" : "WhatsApp the seller", systemImage: "phone.bubble.left.fill")
                        .font(.headline).frame(maxWidth: .infinity).padding(.vertical, 13)
                        .foregroundColor(.white).background(RoundedRectangle(cornerRadius: 14).fill(green))
                }
            }
            if let share = URL(string: "https://wa.me/?text=" + ((title + " - " + link).addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? "")) {
                Link(destination: share) {
                    Label(fr ? "Partager sur WhatsApp" : "Share on WhatsApp", systemImage: "square.and.arrow.up")
                        .font(.subheadline.weight(.semibold)).frame(maxWidth: .infinity).padding(.vertical, 11)
                        .foregroundColor(green).background(RoundedRectangle(cornerRadius: 14).stroke(green, lineWidth: 1.5))
                }
            }
            // Visible "Share" (the toolbar icon was easy to miss): Apple's sheet with Facebook, Instagram, Messages, Mail…
            Button { sharing = true } label: {
                Label(fr ? "Partager (Facebook, Instagram, Messages…)" : "Share (Facebook, Instagram, Messages…)", systemImage: "square.and.arrow.up")
                    .font(.subheadline.weight(.semibold)).frame(maxWidth: .infinity).padding(.vertical, 11)
                    .foregroundColor(sea).background(RoundedRectangle(cornerRadius: 14).stroke(sea, lineWidth: 1.5))
            }
        }.padding(.horizontal)
    }

    /// The seller's own listing: manage it instead of contacting yourself (same panel as the website).
    private var ownerPanel: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text(fr ? "Gérer votre annonce" : "Manage your listing").font(.title3.weight(.bold)).foregroundColor(ink)
                Spacer(minLength: 8)
                Text(fr ? "En ligne" : "Online")
                    .font(.footnote.weight(.heavy))
                    .foregroundColor(Color(red: 21 / 255, green: 128 / 255, blue: 61 / 255))
                    .padding(.horizontal, 10).padding(.vertical, 4)
                    .background(Capsule().fill(Color(red: 231 / 255, green: 245 / 255, blue: 236 / 255)))
            }
            Text(fr ? "Les acheteurs vous écrivent depuis cette page. Leurs messages arrivent dans Messages."
                    : "Buyers write to you from this page. Their messages arrive in Messages.")
                .font(.subheadline).foregroundColor(ink.opacity(0.7))
            Button { model.manage(listing) } label: {
                Label(fr ? "Modifier, marquer vendue ou supprimer" : "Edit, mark as sold or delete", systemImage: "slider.horizontal.3")
                    .font(.headline)
                    .frame(maxWidth: .infinity, minHeight: 48)
                    .foregroundColor(sea)
                    .background(RoundedRectangle(cornerRadius: 12).stroke(sea, lineWidth: 1.5))
            }
            Button { model.messages() } label: {
                Label(fr ? "Messages des acheteurs" : "Messages from buyers", systemImage: "bubble.left.and.bubble.right.fill")
                    .font(.headline)
                    .frame(maxWidth: .infinity, minHeight: 48)
                    .foregroundColor(.white)
                    .background(RoundedRectangle(cornerRadius: 12).fill(sea))
            }
        }
        .padding(16)
        .background(RoundedRectangle(cornerRadius: 16).fill(Color.white))
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(ink.opacity(0.2), lineWidth: 1.5))
        .padding(.horizontal)
    }

    private var sellerDisplayName: String {
        listing.sellerName ?? (fr ? "Vendeur" : "Seller")
    }

    private var sellerCount: Int {
        guard let sellerId = listing.sellerId else { return 0 }
        return model.listings.filter { $0.sellerId == sellerId }.count
    }

    private var sellerSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            Divider()
            Text(fr ? "Vendu par" : "Sold by").font(.title3.weight(.bold)).foregroundColor(ink)
            if let sellerId = listing.sellerId, sellerCount > 0 {
                NavigationLink(destination: SXMSellerListings(sellerId: sellerId, name: sellerDisplayName, model: model)) {
                    sellerCard(chevron: true)
                }
                .buttonStyle(.plain)
            } else {
                sellerCard(chevron: false)
            }
            trustLine
            followButton
        }
        .padding(.horizontal)
    }

    @ViewBuilder private var trustLine: some View {
        if trust.stars > 0 || trust.trusted {
            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 10) {
                    if trust.stars > 0 {
                        HStack(spacing: 2) {
                            ForEach(1...5, id: \.self) { n in
                                Image(systemName: "star.fill").foregroundColor(n <= trust.stars ? Self.starGold : ink.opacity(0.18))
                            }
                        }
                        .accessibilityElement(children: .ignore)
                        .accessibilityLabel("\(trust.stars)/5")
                    }
                    if trust.trusted {
                        Text(fr ? "✓ Vendeur de confiance" : "✓ Trusted seller")
                            .font(.footnote.weight(.bold)).foregroundColor(Self.trustText)
                            .padding(.horizontal, 10).padding(.vertical, 4)
                            .background(Capsule().fill(Self.trustFill))
                    }
                }
                Text(fr ? "Évalué par Buy Sell Trade SXM" : "Rated by Buy Sell Trade SXM")
                    .font(.footnote).foregroundColor(ink.opacity(0.65))
            }
        }
    }

    // Website colours #F2B705, #075663 and #E2F1EE.
    private static let starGold = Color(red: 242.0 / 255, green: 183.0 / 255, blue: 5.0 / 255)
    private static let trustText = Color(red: 7.0 / 255, green: 86.0 / 255, blue: 99.0 / 255)
    private static let trustFill = Color(red: 226.0 / 255, green: 241.0 / 255, blue: 238.0 / 255)

    private func sellerCard(chevron: Bool) -> some View {
        let name = sellerDisplayName
        let initial = String(name.trimmingCharacters(in: .whitespaces).prefix(1)).uppercased()
        var detail = ""
        if sellerCount == 1 { detail = fr ? "1 annonce" : "1 listing" }
        if sellerCount > 1 { detail = fr ? "\(sellerCount) annonces" : "\(sellerCount) listings" }
        return HStack(spacing: 14) {
            Text(initial.isEmpty ? "?" : initial)
                .font(.title2.weight(.bold))
                .foregroundColor(.white)
                .frame(width: 52, height: 52)
                .background(Circle().fill(SXMListing.avatarColor(name)))
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 3) {
                Text(name).font(.headline).foregroundColor(ink)
                if !detail.isEmpty {
                    Text(detail).font(.subheadline).foregroundColor(ink.opacity(0.65))
                }
            }
            Spacer(minLength: 8)
            if chevron {
                Image(systemName: "chevron.right").foregroundColor(ink).accessibilityHidden(true)
            }
        }
        .padding(14)
        .background(RoundedRectangle(cornerRadius: 16).fill(Color.white))
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(ink.opacity(0.2), lineWidth: 1.5))
        .accessibilityElement(children: .combine)
    }

    @ViewBuilder private var keyInfoSection: some View {
        let typeName = model.subcategoryName(listing.category, listing.subcategory)
        let rows = listing.keyInfo(french: fr, typeName: typeName)
        if !rows.isEmpty {
            VStack(alignment: .leading, spacing: 0) {
                Divider()
                Text(fr ? "Les informations clés" : "Key information")
                    .font(.title3.weight(.bold)).foregroundColor(ink)
                    .padding(.top, 14).padding(.bottom, 4)
                ForEach(rows) { row in
                    HStack(alignment: .top, spacing: 12) {
                        Text(row.label).foregroundColor(ink.opacity(0.65))
                            .frame(maxWidth: .infinity, alignment: .leading)
                        Text(row.value).fontWeight(.semibold).foregroundColor(ink)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    .font(.subheadline)
                    .padding(.vertical, 10)
                    .accessibilityElement(children: .combine)
                }
            }
            .padding(.horizontal)
        }
    }

    @ViewBuilder private var descriptionSection: some View {
        if let text = listing.description, !text.isEmpty {
            let long = text.count > 320 || text.split(separator: "\n").count > 6
            // Own tinted box so the description stands apart from the other listing info (same as the website).
            let boxShape = RoundedRectangle(cornerRadius: 16)
            VStack(alignment: .leading, spacing: 8) {
                Text("Description").font(.title3.weight(.bold)).foregroundColor(ink)
                Text(text).font(.body).foregroundColor(ink)
                    .lineLimit(long && !descriptionOpen ? 6 : nil)
                    .textSelection(.enabled)
                if long {
                    Button { descriptionOpen.toggle() } label: {
                        Text(descriptionLinkLabel).font(.subheadline.weight(.bold)).underline().foregroundColor(ink)
                            .frame(minHeight: 44)
                    }
                }
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(boxShape.fill(Self.descriptionTint))
            .overlay(boxShape.stroke(Self.descriptionBorder, lineWidth: 1.5))
            .padding(.horizontal)
        }
    }

    // Website colours #EAF4F5 and rgba(11,110,127,.22).
    private static let descriptionTint = Color(red: 234.0 / 255, green: 244.0 / 255, blue: 245.0 / 255)
    private static let descriptionBorder = Color(red: 11.0 / 255, green: 110.0 / 255, blue: 127.0 / 255).opacity(0.22)

    private var descriptionLinkLabel: String {
        if descriptionOpen {
            return fr ? "Voir moins" : "See less"
        }
        return fr ? "Voir plus" : "See more"
    }

    @ViewBuilder private var followButton: some View {
        if let sellerId = listing.sellerId, let on = following {
            Button { toggleFollow(sellerId) } label: {
                Text(followLabel(on))
                    .font(.subheadline.weight(.bold))
                    .padding(.horizontal, 18)
                    .frame(minHeight: 44)
                    .foregroundColor(on ? .white : sea)
                    .background(Capsule().fill(on ? sea : Color.white))
                    .overlay(Capsule().stroke(sea, lineWidth: 1.5))
            }
            .disabled(followBusy)
            if !followNote.isEmpty {
                Text(followNote).font(.footnote).foregroundColor(ink.opacity(0.7))
            }
        }
    }

    private func followLabel(_ on: Bool) -> String {
        if on {
            return fr ? "Suivi ✓" : "Following ✓"
        }
        return fr ? "Suivre" : "Follow"
    }

    private func loadFollow() async {
        guard let sellerId = listing.sellerId else {
            ownershipKnown = true
            return
        }
        do {
            let state = try await model.follow(sellerId, false)
            following = state
            ownListing = state == nil
        } catch {
            following = false
        }
        ownershipKnown = true
    }

    private func toggleFollow(_ sellerId: String) {
        followBusy = true
        followNote = ""
        Task {
            do {
                let now = try await model.follow(sellerId, true)
                following = now
                if now == true {
                    followNote = fr ? "Vous serez prévenu de ses nouvelles annonces." : "You will be notified of their new listings."
                }
            } catch {
                followNote = error.localizedDescription
            }
            followBusy = false
        }
    }

    private func galleryArrow(_ symbol: String, label: String, delta: Int, count: Int) -> some View {
        Button {
            withAnimation(reduceMotion ? nil : .easeInOut(duration: 0.2)) { page = (page + delta + count) % count }
        } label: {
            Image(systemName: symbol).font(.headline).foregroundColor(ink)
                .frame(width: 44, height: 44).background(Circle().fill(Color.white))
        }.accessibilityLabel(label)
    }

    /// Places the area on a map with Apple's geocoder (no coordinates are stored with listings).
    private func locate() async {
        guard region == nil, let area = listing.area, !area.isEmpty else { return }
        let island = listing.side == "nl" ? "Sint Maarten" : "Saint-Martin"
        let marks = try? await CLGeocoder().geocodeAddressString("\(area), \(island)")
        guard let c = marks?.first?.location?.coordinate,
              (17.9...18.2).contains(c.latitude), (-63.2 ... -62.9).contains(c.longitude) else { return }
        region = MKCoordinateRegion(center: c, span: MKCoordinateSpan(latitudeDelta: 0.04, longitudeDelta: 0.04))
    }

    private func openInMaps(_ c: CLLocationCoordinate2D) {
        let item = MKMapItem(placemark: MKPlacemark(coordinate: c))
        item.name = listing.area
        item.openInMaps()
    }
}

struct SXMPin: Identifiable {
    let id = UUID()
    let coordinate: CLLocationCoordinate2D
}

extension URL: Identifiable {
    public var id: String { absoluteString }
}

/// Full-screen photo with pinch to zoom and double tap.
/// Full-screen photos: centred, swipe between them, pinch or double-tap to zoom;
/// the listing title, price and one small banner fill the space under the photo.
struct SXMZoomView: View {
    let urls: [URL]
    @State var page: Int
    let title: String
    let price: String?
    let french: Bool
    let adsAllowed: Bool
    @Environment(\.dismiss) private var dismiss
    @State private var scale: CGFloat = 1
    @State private var lastScale: CGFloat = 1

    private var counter: String {
        if urls.count < 2 { return "" }
        return String(page + 1) + " / " + String(urls.count)
    }

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text(counter).font(.subheadline.weight(.semibold)).foregroundColor(.white.opacity(0.85))
                Spacer()
                Button { dismiss() } label: {
                    Image(systemName: "xmark.circle.fill").font(.largeTitle).foregroundColor(.white.opacity(0.85))
                }
                .accessibilityLabel(french ? "Fermer" : "Close")
            }
            .padding(.horizontal)
            .padding(.top, 8)

            TabView(selection: $page) {
                ForEach(Array(urls.enumerated()), id: \.offset) { index, url in
                    SXMRemoteImage(url: url, fill: false)
                        .scaleEffect(index == page ? scale : 1)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .tag(index)
                }
            }
            .tabViewStyle(.page(indexDisplayMode: .never))
            .simultaneousGesture(MagnificationGesture()
                .onChanged { scale = max(1, min(5, lastScale * $0)) }
                .onEnded { _ in lastScale = scale })
            .onTapGesture(count: 2) {
                withAnimation(.spring()) { scale = scale > 1 ? 1 : 2.5; lastScale = scale }
            }
            .onChange(of: page) { _ in
                scale = 1
                lastScale = 1
            }

            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(.headline).foregroundColor(.white).lineLimit(2)
                Text(price ?? (french ? "Prix sur demande" : "Price on Request"))
                    .font(.title3.weight(.heavy)).foregroundColor(Color(red: 140 / 255, green: 214 / 255, blue: 226 / 255))
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal)
            .padding(.vertical, 12)

            if adsAllowed {
                SXMInlineAdSection(french: french, maxHeight: 60, unit: SXMAdUnit.photoViewer)
                    .padding(.horizontal)
                    .padding(.bottom, 8)
            }
        }
        .background(Color.black.ignoresSafeArea())
    }
}

struct SXMSavedView: View {
    @ObservedObject var model: SXMBrowseModel
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationView {
            ScrollView {
                if model.saved.isEmpty {
                    VStack(spacing: 10) {
                        Image(systemName: "heart").font(.largeTitle).foregroundColor(ink.opacity(0.4))
                        Text(model.french ? "Touchez ♡ sur une annonce pour la garder ici, même sans connexion."
                                          : "Tap ♡ on a listing to keep it here, even offline.")
                            .multilineTextAlignment(.center).foregroundColor(ink)
                    }
                    .padding(40)
                } else {
                    SXMListingGrid(listings: model.saved, model: model).padding(.vertical)
                }
            }
            .background(paper.ignoresSafeArea())
            .navigationTitle(model.french ? "Enregistrées" : "Saved")
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button(model.french ? "Fermer" : "Close") { dismiss() }
                }
            }
        }
        .navigationViewStyle(.stack)
        .accentColor(sea)
    }
}

struct SXMShareSheet: UIViewControllerRepresentable {
    let items: [Any]
    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: items, applicationActivities: nil)
    }
    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}

// MARK: - Showrooms (Vehicles > Dealer inventory, Car rentals), same as the website's dealer-showroom.js.
// Simple statements only: large mixed literals slow Xcode's type checker down to a build failure.

enum SXMShowroomMode { case dealer, rental }

private let showroomGold = Color(red: 242 / 255, green: 183 / 255, blue: 5 / 255)

extension SXMListing {
    static func showroomWord(_ key: String, french fr: Bool) -> String? {
        var words: [String: String] = [:]
        words["inspection"] = fr ? "Contrôle OK" : "Inspected"
        words["financing"] = fr ? "Financement" : "Financing"
        words["trade-in"] = fr ? "Reprise" : "Trade-in"
        words["delivery"] = fr ? "Livraison" : "Delivery"
        words["registration"] = fr ? "Immatriculation prise en charge" : "Registration handled"
        words["insurance"] = fr ? "Aide à l'assurance" : "Insurance assistance"
        words["ac"] = fr ? "Climatisation" : "Air conditioning"
        words["4x4"] = "4x4"
        words["convertible"] = fr ? "Cabriolet" : "Convertible"
        words["child-seat"] = fr ? "Siège enfant" : "Child seat"
        words["carplay"] = "CarPlay"
        words["airport-sxm"] = fr ? "Aéroport Juliana" : "Juliana Airport"
        words["airport-gce"] = fr ? "Aéroport Grand Case" : "Grand Case Airport"
        words["port"] = "Port"
        words["hotel"] = fr ? "À l'hôtel" : "At your hotel"
        return words[key]
    }

    func showroomPerks(_ mode: SXMShowroomMode, french fr: Bool) -> [String] {
        var keys: [String] = []
        if mode == .rental {
            keys = (handover ?? []) + (equipment ?? [])
        } else {
            keys = perks ?? []
        }
        var out: [String] = []
        if mode == .dealer, let w = warranty?.trimmingCharacters(in: .whitespacesAndNewlines), !w.isEmpty {
            out.append((fr ? "Garantie " : "Warranty ") + String(w.prefix(24)))
        }
        for key in keys {
            if let word = SXMListing.showroomWord(key, french: fr) { out.append(word) }
        }
        return Array(out.prefix(4))
    }

    func showroomSpecs(_ mode: SXMShowroomMode, french fr: Bool, typeName: String?) -> [String] {
        var out: [String] = []
        var fuels: [String: String] = [:]
        fuels["gas"] = fr ? "Essence" : "Gas"
        fuels["diesel"] = "Diesel"
        fuels["hybrid"] = fr ? "Hybride" : "Hybrid"
        fuels["electric"] = fr ? "Électrique" : "Electric"
        var gears: [String: String] = [:]
        gears["automatic"] = "Auto"
        gears["manual"] = fr ? "Manuelle" : "Manual"
        if mode == .rental {
            if let name = typeName { out.append(name) }
            if let n = seats, n > 0 { out.append("\(n) " + (fr ? "places" : "seats")) }
        } else {
            if let year = vehicle?.year { out.append(year) }
            if let raw = vehicle?.km, let n = Double(raw.replacingOccurrences(of: " ", with: "")), n > 0 {
                let f = NumberFormatter()
                f.numberStyle = .decimal
                f.maximumFractionDigits = 0
                f.locale = Locale(identifier: fr ? "fr_FR" : "en_US")
                let number: String = f.string(from: NSNumber(value: n)) ?? raw
                out.append(number + " km")
            }
        }
        if let code = vehicle?.transmission, let gear = gears[code] { out.append(gear) }
        if let code = vehicle?.fuel, let fuel = fuels[code] { out.append(fuel) }
        return out
    }

    func showroomSeller(_ mode: SXMShowroomMode, french fr: Bool) -> String {
        if let name = sellerName { return name }
        if mode == .rental { return fr ? "Loueur" : "Rental" }
        return fr ? "Concessionnaire" : "Dealer"
    }

    func showroomKey(_ mode: SXMShowroomMode, french fr: Bool) -> String {
        sellerId ?? showroomSeller(mode, french: fr)
    }
}

/// Vehicles: the banner that opens the dealer showroom.
struct SXMShowroomEntry: View {
    let count: Int
    let french: Bool
    let open: () -> Void
    var body: some View {
        Button(action: open) {
            VStack(alignment: .leading, spacing: 6) {
                Text(french ? "SHOWROOM CONCESSIONNAIRES" : "DEALER SHOWROOM")
                    .font(.system(size: 12, weight: .heavy)).tracking(1).foregroundColor(showroomGold)
                Text(french ? "Les voitures des concessionnaires Pro de l'île" : "Cars from the island's Pro dealers")
                    .font(.headline).foregroundColor(.white).multilineTextAlignment(.leading)
                Text(label + " ›")
                    .font(.subheadline.weight(.heavy)).foregroundColor(ink)
                    .padding(.horizontal, 14).padding(.vertical, 7)
                    .background(Capsule().fill(showroomGold))
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(18)
            .background(RoundedRectangle(cornerRadius: 18).fill(LinearGradient(colors: [ink, sea], startPoint: .topLeading, endPoint: .bottomTrailing)))
        }
        .buttonStyle(.plain)
        .padding(.horizontal, 20)
    }
    private var label: String {
        if count == 0 { return french ? "Découvrir le showroom" : "Visit the showroom" }
        if french { return "Voir les \(count) voitures" }
        return "See \(count) car" + (count == 1 ? "" : "s")
    }
}

/// Button to the website's directory of real estate or car rental agencies (same look as the showroom entry).
struct SXMAgencyEntry: View {
    let estate: Bool
    let french: Bool
    let open: () -> Void
    var body: some View {
        Button(action: open) {
            VStack(alignment: .leading, spacing: 6) {
                Text(kicker)
                    .font(.system(size: 12, weight: .heavy)).tracking(1).foregroundColor(showroomGold)
                Text(title)
                    .font(.headline).foregroundColor(.white).multilineTextAlignment(.leading)
                Text(french ? "Voir les agences ›" : "See the agencies ›")
                    .font(.subheadline.weight(.heavy)).foregroundColor(ink)
                    .padding(.horizontal, 14).padding(.vertical, 7)
                    .background(Capsule().fill(showroomGold))
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(18)
            .background(RoundedRectangle(cornerRadius: 18).fill(LinearGradient(colors: [ink, sea], startPoint: .topLeading, endPoint: .bottomTrailing)))
        }
        .buttonStyle(.plain)
        .padding(.horizontal, 20)
    }
    private var kicker: String {
        if estate { return french ? "AGENCES IMMOBILIÈRES" : "REAL ESTATE AGENCIES" }
        return french ? "AGENCES DE LOCATION" : "CAR RENTAL AGENCIES"
    }
    private var title: String {
        if estate { return french ? "Toutes les agences de l'île et leurs biens" : "Every agency on the island and its properties" }
        return french ? "Tous les loueurs de l'île et leur flotte" : "Every rental company on the island and its fleet"
    }
}

struct SXMShowroomSeller: Identifiable {
    let id: String
    let name: String
    var count: Int
    var pro: Bool
}

/// The showroom itself: banner, row of dealers / agencies, big car cards.
struct SXMShowroom: View {
    let mode: SXMShowroomMode
    let listings: [SXMListing]
    @ObservedObject var model: SXMBrowseModel
    @Binding var seller: String?
    private var fr: Bool { model.french }

    private var ordered: [SXMListing] {
        if mode == .dealer { return listings }
        let pro = listings.filter { $0.isPro == true }
        let rest = listings.filter { $0.isPro != true }
        return pro + rest
    }
    private var sellers: [SXMShowroomSeller] {
        var list: [SXMShowroomSeller] = []
        for l in ordered {
            let key = l.showroomKey(mode, french: fr)
            if let i = list.firstIndex(where: { $0.id == key }) {
                list[i].count += 1
                if l.isPro == true { list[i].pro = true }
            } else {
                list.append(SXMShowroomSeller(id: key, name: l.showroomSeller(mode, french: fr), count: 1, pro: l.isPro == true))
            }
        }
        return list
    }
    private var shown: [SXMListing] {
        guard let seller = seller else { return ordered }
        return ordered.filter { $0.showroomKey(mode, french: fr) == seller }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            hero
            if sellers.count > 1 { sellerRow }
            if shown.isEmpty {
                VStack(alignment: .leading, spacing: 6) {
                    Text(emptyTitle).font(.headline).foregroundColor(ink)
                    Text(emptyText).font(.subheadline).foregroundColor(ink.opacity(0.7))
                }
                .frame(maxWidth: .infinity, alignment: .leading).padding(20)
                .background(RoundedRectangle(cornerRadius: 18).fill(Color.white))
                .padding(.horizontal, 20)
            } else {
                LazyVStack(spacing: 18) {
                    ForEach(shown) { l in
                        NavigationLink(destination: SXMListingDetail(listing: l, model: model)) {
                            SXMShowroomCard(listing: l, mode: mode, model: model)
                        }.buttonStyle(.plain)
                    }
                }.padding(.horizontal, 20)
            }
        }
    }

    private var hero: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(kicker).font(.system(size: 12, weight: .heavy)).tracking(1).foregroundColor(showroomGold)
            Text(title).font(.system(size: 24, weight: .bold, design: .rounded)).foregroundColor(.white)
            Text(subtitle).font(.subheadline).foregroundColor(.white.opacity(0.86))
            HStack(spacing: 8) {
                stat(ordered.count, fr ? "voitures" : "cars")
                stat(sellers.count, sellerWord)
            }
            Button { model.post() } label: {
                Text(action).font(.subheadline.weight(.heavy)).foregroundColor(ink)
                    .padding(.horizontal, 18).frame(minHeight: 44)
                    .background(RoundedRectangle(cornerRadius: 14).fill(showroomGold))
            }.buttonStyle(.plain)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .background(RoundedRectangle(cornerRadius: 22).fill(LinearGradient(colors: [ink, sea], startPoint: .topLeading, endPoint: .bottomTrailing)))
        .padding(.horizontal, 20)
    }
    private func stat(_ n: Int, _ word: String) -> some View {
        HStack(spacing: 4) {
            Text("\(n)").font(.subheadline.weight(.heavy)).foregroundColor(showroomGold)
            Text(word).font(.subheadline).foregroundColor(.white)
        }
        .padding(.horizontal, 12).padding(.vertical, 7)
        .background(Capsule().fill(Color.white.opacity(0.12)))
    }
    private var sellerRow: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                ForEach(sellers) { s in
                    sellerButton(s)
                }
            }.padding(.horizontal, 20)
        }
    }
    private func sellerButton(_ s: SXMShowroomSeller) -> some View {
        let picked = seller == s.id
        return Button { seller = picked ? nil : s.id } label: {
            HStack(spacing: 8) {
                Text(String(s.name.prefix(1)).uppercased())
                    .font(.subheadline.weight(.heavy)).foregroundColor(showroomGold)
                    .frame(width: 34, height: 34).background(Circle().fill(ink))
                    .overlay(Circle().stroke(s.pro ? showroomGold : Color.clear, lineWidth: 2))
                Text(s.name).font(.subheadline.weight(.bold))
                Text("\(s.count)").font(.caption)
            }
            .foregroundColor(picked ? .white : ink)
            .padding(.leading, 4).padding(.trailing, 14).frame(minHeight: 44)
            .background(Capsule().fill(picked ? sea : Color.white))
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(picked ? .isSelected : [])
    }
    private var kicker: String {
        if mode == .rental { return fr ? "LOCATION DE VOITURES" : "CAR RENTALS" }
        return fr ? "SHOWROOM CONCESSIONNAIRES" : "DEALER SHOWROOM"
    }
    private var title: String {
        if mode == .rental { return fr ? "Louez votre voiture à Saint-Martin" : "Rent your car in St. Martin" }
        return fr ? "Les voitures des concessionnaires Pro de Saint-Martin" : "Cars from Pro dealers across St. Martin"
    }
    private var subtitle: String {
        if mode == .rental {
            return fr ? "Agences de l'île, prix par jour et par semaine, remise à l'aéroport selon l'agence." : "Island agencies, daily and weekly rates, airport hand-over depending on the agency."
        }
        return fr ? "Des professionnels vérifiés : garantie, financement et reprise selon le garage." : "Verified businesses: warranty, financing and trade-in, depending on the dealer."
    }
    private var sellerWord: String {
        if mode == .rental { return fr ? "agences" : "agencies" }
        return fr ? "concessionnaires" : "dealers"
    }
    private var action: String {
        if mode == .rental { return fr ? "Loueur ? Publiez votre flotte" : "A rental agency? List your fleet" }
        return fr ? "Concessionnaire ? Publiez vos voitures" : "A dealer? List your cars"
    }
    private var emptyTitle: String {
        if mode == .rental { return fr ? "Aucune voiture à louer ici" : "No rental cars here" }
        return fr ? "Le showroom ouvre bientôt" : "The showroom opens soon"
    }
    private var emptyText: String {
        if mode == .rental { return fr ? "Essayez une autre zone." : "Try another area." }
        return fr ? "Les premiers concessionnaires Pro y présenteront leurs voitures." : "The first Pro dealers will show their cars here."
    }
}

struct SXMShowroomCard: View {
    let listing: SXMListing
    let mode: SXMShowroomMode
    @ObservedObject var model: SXMBrowseModel
    private var fr: Bool { model.french }
    private var badge: String? {
        if mode == .dealer { return fr ? "Concessionnaire Pro" : "Pro dealer" }
        if listing.isPro == true { return fr ? "Agence Pro" : "Pro agency" }
        return nil
    }
    private var cta: String {
        if mode == .rental { return fr ? "Réserver ›" : "Book ›" }
        return fr ? "Voir la voiture ›" : "View car ›"
    }
    private var priceText: String? {
        guard let price = listing.priceLabel else { return fr ? "Prix sur demande" : "Price on Request" }
        if mode == .rental { return price + (fr ? " / jour" : " / day") }
        return price
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            photo
            details
        }
        .background(Color.white)
        .clipShape(RoundedRectangle(cornerRadius: 20))
        .overlay(RoundedRectangle(cornerRadius: 20).stroke(badge == nil ? ink.opacity(0.12) : showroomGold.opacity(0.65), lineWidth: 1))
        .shadow(color: ink.opacity(0.1), radius: 10, x: 0, y: 6)
    }
    private var photo: some View {
        Color.clear.aspectRatio(16.0 / 10.0, contentMode: .fit)
            .overlay(SXMRemoteImage(url: listing.thumbURL, fill: true))
            .clipped()
            .overlay(alignment: .bottomLeading) {
                if let badge = badge {
                    Text("✓ " + badge).font(.caption.weight(.heavy)).foregroundColor(ink)
                        .padding(.horizontal, 11).padding(.vertical, 6)
                        .background(Capsule().fill(showroomGold)).padding(12)
                }
            }
            .overlay(alignment: .topTrailing) {
                Button { model.toggleSaved(listing) } label: {
                    Image(systemName: model.isSaved(listing) ? "heart.fill" : "heart")
                        .font(.system(size: 19, weight: .medium)).foregroundColor(sea)
                        .frame(width: 44, height: 44).background(Circle().fill(Color.white))
                }
                .buttonStyle(.plain).padding(10)
                .accessibilityLabel(saveLabel)
            }
    }
    private var saveLabel: String {
        let saved = model.isSaved(listing)
        if fr { return saved ? "Retirer des favoris" : "Enregistrer" }
        return saved ? "Remove from saved" : "Save listing"
    }
    private var details: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(listing.showroomSeller(mode, french: fr).uppercased())
                .font(.caption.weight(.heavy)).foregroundColor(sea)
            Text(listing.displayTitle(french: fr)).font(.headline).foregroundColor(ink).lineLimit(2)
            let specs = listing.showroomSpecs(mode, french: fr, typeName: model.subcategoryName(listing.category, listing.subcategory))
            if !specs.isEmpty {
                SXMChipFlow(items: specs, fill: Color(red: 241 / 255, green: 237 / 255, blue: 229 / 255), text: ink)
            }
            let perks = listing.showroomPerks(mode, french: fr).map { "✓ " + $0 }
            if !perks.isEmpty {
                SXMChipFlow(items: perks, fill: sea.opacity(0.1), text: sea)
            }
            HStack(alignment: .center) {
                VStack(alignment: .leading, spacing: 2) {
                    if let priceText = priceText { Text(priceText).font(.title3.weight(.heavy)).foregroundColor(ink) }
                    if let weekly = listing.weeklyRateLabel(french: fr) { Text(weekly).font(.caption).foregroundColor(sea) }
                }
                Spacer(minLength: 8)
                Text(cta).font(.subheadline.weight(.heavy)).foregroundColor(.white)
                    .padding(.horizontal, 14).padding(.vertical, 8)
                    .background(RoundedRectangle(cornerRadius: 12).fill(sea))
            }
            Label(listing.area ?? listing.place, systemImage: "mappin.and.ellipse")
                .font(.caption).foregroundColor(ink.opacity(0.7)).lineLimit(1)
        }
        .padding(16)
        .accessibilityElement(children: .combine)
    }
}

/// Small labels, two per line, so each stays readable on a narrow phone.
struct SXMChipFlow: View {
    let items: [String]
    let fill: Color
    let text: Color
    // shortcut: fixed two per line; measure text widths if longer rows are wanted on wide screens.
    private var rows: [[String]] {
        var out: [[String]] = []
        var i = 0
        while i < items.count {
            let end = min(i + 2, items.count)
            out.append(Array(items[i..<end]))
            i = end
        }
        return out
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            ForEach(rows.indices, id: \.self) { r in
                HStack(spacing: 6) {
                    ForEach(rows[r], id: \.self) { item in
                        Text(item).font(.caption.weight(.semibold)).foregroundColor(text).lineLimit(1)
                            .padding(.horizontal, 9).padding(.vertical, 4)
                            .background(RoundedRectangle(cornerRadius: 8).fill(fill))
                    }
                }
            }
        }
    }
}

/// One subcategory in the home screen's chip row; count = listings shown in it.
struct SXMSubcategoryChoice: Identifiable {
    let id: String
    let name: String
    var count: Int = 0
}
