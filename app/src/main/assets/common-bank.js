/* Original practice items. These are kept separate from the supplied previous-year papers. */
(() => {
  const groups = {
    awareness: [
      ["Which part of the Indian Constitution contains the Fundamental Duties?", ["Part III", "Part IV", "Part IVA", "Part V"], 2, "Article 51A in Part IVA lists the Fundamental Duties."],
      ["Who appoints the Comptroller and Auditor General of India?", ["The Prime Minister", "The President", "The Speaker of the Lok Sabha", "The Finance Minister"], 1, "Article 148 provides for appointment by the President."],
      ["A Money Bill can be introduced only in which house of Parliament?", ["Rajya Sabha", "Either house", "A joint sitting", "Lok Sabha"], 3, "A Money Bill originates in the Lok Sabha. The Rajya Sabha may recommend amendments."],
      ["Which constitutional amendment gave constitutional status to Panchayati Raj institutions?", ["73rd", "42nd", "44th", "86th"], 0, "The 73rd Amendment added Part IX on panchayats."],
      ["The Tropic of Cancer passes through which of these Indian states?", ["Punjab", "Kerala", "Madhya Pradesh", "Tamil Nadu"], 2, "The Tropic of Cancer crosses central India, including Madhya Pradesh."],
      ["Which river flows west into the Arabian Sea?", ["Godavari", "Narmada", "Mahanadi", "Krishna"], 1, "The Narmada flows west through a rift valley to the Gulf of Khambhat."],
      ["India’s first passenger train in 1853 connected Bombay with which place?", ["Pune", "Surat", "Nagpur", "Thane"], 3, "The train ran from Bori Bunder in Bombay to Thane on 16 April 1853."],
      ["In which year was the Constitution of India adopted by the Constituent Assembly?", ["1949", "1947", "1950", "1952"], 0, "The Assembly adopted the Constitution on 26 November 1949. It came into force on 26 January 1950."],
      ["The Dandi March directly challenged which British levy?", ["Land revenue", "The salt tax", "A tax on tea", "A tax on cotton"], 1, "Gandhi marched to Dandi in 1930 to challenge the salt laws."],
      ["Which body formulates monetary policy through India’s Monetary Policy Committee?", ["SEBI", "NITI Aayog", "Reserve Bank of India", "Finance Commission"], 2, "The RBI’s Monetary Policy Committee decides the policy repo rate."],
      ["Which is the largest Indian state by area?", ["Maharashtra", "Uttar Pradesh", "Madhya Pradesh", "Rajasthan"], 3, "Rajasthan has the largest geographical area among Indian states."],
      ["Who chairs a joint sitting of the two houses of Parliament when the Speaker is present?", ["Speaker of the Lok Sabha", "Vice-President", "President", "Prime Minister"], 0, "The Speaker of the Lok Sabha presides over a joint sitting."],
      ["Where is the headquarters of the Indian Space Research Organisation?", ["Hyderabad", "Bengaluru", "Ahmedabad", "Sriharikota"], 1, "ISRO is headquartered in Bengaluru. Sriharikota is a launch site."],
      ["Which schedule of the Constitution lists the recognised languages?", ["Fifth", "Seventh", "Eighth", "Tenth"], 2, "The Eighth Schedule lists the scheduled languages."],
      ["The Ajanta caves are located in which state?", ["Odisha", "Gujarat", "Karnataka", "Maharashtra"], 3, "The Buddhist rock-cut caves of Ajanta are in Maharashtra."],
      ["Which soil is especially associated with cotton cultivation on the Deccan Plateau?", ["Black soil", "Laterite soil", "Desert soil", "Mountain soil"], 0, "Black or regur soil retains moisture well and is associated with cotton cultivation."],
      ["Who was the first President of independent India?", ["S. Radhakrishnan", "Rajendra Prasad", "V. V. Giri", "Zakir Husain"], 1, "Rajendra Prasad assumed the presidency when India became a republic in 1950."],
      ["Which organisation publishes the Human Development Report?", ["IMF", "UNESCO", "UNDP", "WTO"], 2, "The United Nations Development Programme publishes the Human Development Report."],
      ["Which fundamental right is directly protected by Article 21?", ["Freedom of trade", "Equality of opportunity in public employment", "Freedom of religion", "Life and personal liberty"], 3, "Article 21 protects life and personal liberty."],
      ["The ancient port of Lothal is in which present-day state?", ["Gujarat", "Rajasthan", "Bihar", "Assam"], 0, "Lothal is a Harappan site in Gujarat."]
    ],
    science: [
      ["A 6 Ω resistor is connected across 12 V. What current flows through it?", ["0.5 A", "2 A", "6 A", "72 A"], 1, "Ohm’s law gives I = V/R = 12/6 = 2 A."],
      ["A ray enters glass from air at an oblique angle. In which direction does it bend?", ["Away from the normal", "Along the boundary", "Towards the normal", "Back into the air"], 2, "Glass has a higher refractive index than air, so the ray bends towards the normal."],
      ["Which SI unit measures electric power?", ["Joule", "Volt", "Coulomb", "Watt"], 3, "One watt is one joule of energy transferred per second."],
      ["A 2 kg body accelerates at 3 m/s². What is the net force?", ["6 N", "1.5 N", "5 N", "9 N"], 0, "Newton’s second law gives F = ma = 2 × 3 = 6 N."],
      ["Sound cannot propagate through which medium?", ["Steel", "Vacuum", "Water", "Air"], 1, "Sound is a mechanical wave and requires particles to transfer energy."],
      ["What is the pH of a neutral aqueous solution at 25 °C?", ["0", "1", "7", "14"], 2, "At 25 °C, a neutral solution has equal hydrogen and hydroxide ion concentrations of 10⁻⁷ mol/L."],
      ["Which gas evolves when dilute hydrochloric acid reacts with zinc?", ["Oxygen", "Nitrogen", "Chlorine", "Hydrogen"], 3, "Zn + 2HCl → ZnCl₂ + H₂."],
      ["Which particle determines the atomic number of an element?", ["Proton", "Neutron", "Electron in the outer shell", "Molecule"], 0, "The atomic number equals the number of protons in the nucleus."],
      ["Which process changes a solid directly into a gas?", ["Condensation", "Sublimation", "Freezing", "Fusion"], 1, "Sublimation bypasses the liquid phase."],
      ["A machine does 600 J of work in 20 s. What is its average power?", ["12 W", "120 W", "30 W", "300 W"], 2, "Average power is work divided by time, or 600/20 = 30 W."],
      ["A 2 kg object moves at 4 m/s. What is its kinetic energy?", ["4 J", "8 J", "32 J", "16 J"], 3, "Kinetic energy is ½mv² = ½ × 2 × 4² = 16 J."],
      ["Which acid is present in vinegar?", ["Acetic acid", "Citric acid", "Lactic acid", "Sulfuric acid"], 0, "Vinegar contains a dilute aqueous solution of acetic acid."],
      ["Which lens corrects short-sightedness (myopia)?", ["Convex lens", "Concave lens", "Cylindrical convex lens only", "Plane glass plate"], 1, "A diverging lens allows distant objects to focus on the retina."],
      ["In a series circuit, which quantity is the same through every resistor?", ["Power", "Voltage drop", "Current", "Resistance"], 2, "A series circuit has a single path for charge flow."],
      ["Which of these is a chemical change?", ["Melting ice", "Condensing steam", "Grinding chalk", "Rusting iron"], 3, "Rusting produces new iron oxide compounds."],
      ["Which substance is used to test for carbon dioxide by turning milky?", ["Limewater", "Distilled water", "Sodium chloride solution", "Dilute ethanol"], 0, "Carbon dioxide forms a calcium carbonate precipitate in limewater."],
      ["A wave has frequency 50 Hz and wavelength 2 m. What is its speed?", ["25 m/s", "100 m/s", "52 m/s", "0.04 m/s"], 1, "Wave speed is fλ = 50 × 2 = 100 m/s."],
      ["Which subatomic particles differ in number between isotopes of the same element?", ["Protons", "Electrons in neutral atoms", "Neutrons", "Protons and electrons equally"], 2, "Isotopes have the same proton number and different neutron numbers."],
      ["Which salt is commonly called baking soda?", ["Sodium carbonate", "Calcium carbonate", "Sodium chloride", "Sodium hydrogen carbonate"], 3, "Baking soda is sodium hydrogen carbonate, NaHCO₃."],
      ["Why does a metal spoon feel colder than wood at the same room temperature?", ["Metal conducts heat away from the hand faster", "Metal always has a lower temperature", "Wood produces heat", "Metal contains less matter"], 0, "The metal’s greater thermal conductivity increases heat flow from the skin."]
    ],
    computers: [
      ["Which memory normally loses its contents when power is switched off?", ["ROM", "SSD", "RAM", "Optical disc"], 2, "Ordinary DRAM and SRAM need power to retain data."],
      ["In a spreadsheet, which reference stays fixed when a formula is copied?", ["A1", "A$1 when copied across columns", "$A1 when copied down rows", "$A$1"], 3, "Both the column and the row are absolute in $A$1."],
      ["How many bits make one byte?", ["8", "4", "16", "32"], 0, "A byte consists of eight bits."],
      ["Which device forwards traffic between different IP networks?", ["Hub", "Router", "Keyboard", "Repeater"], 1, "A router selects a path between networks using IP addresses."],
      ["Which component performs arithmetic and logical operations in a CPU?", ["Control bus", "Power supply", "ALU", "ROM"], 2, "The arithmetic logic unit carries out operations such as addition and comparison."],
      ["Which file format is designed to exchange tabular data as delimited text?", ["PNG", "MP3", "EXE", "CSV"], 3, "CSV stores records as lines and separates fields with delimiters, usually commas."],
      ["Which action is an example of two-factor authentication?", ["Using a password and a hardware security key", "Entering the same password twice", "Using two usernames", "Changing a wallpaper"], 0, "A password is a knowledge factor and a security key is a possession factor."],
      ["What does a DNS resolver look up for a domain name in an A record?", ["A MAC address", "An IPv4 address", "An encryption key", "A port number"], 1, "An A record maps a hostname to an IPv4 address."],
      ["Which application category manages files, memory and processes?", ["Spreadsheet", "Presentation editor", "Operating system", "Web page"], 2, "The operating system manages system resources for applications."],
      ["What is binary 1010 in decimal?", ["8", "9", "12", "10"], 3, "1010₂ = 1×8 + 0×4 + 1×2 + 0×1 = 10."],
      ["Which spreadsheet function adds values in a range?", ["SUM", "COUNT", "MAX", "ROUND"], 0, "SUM(A1:A5) adds the numerical values from A1 through A5."],
      ["Which technology is used for a short-range connection between wireless headphones and a phone?", ["Ethernet", "Bluetooth", "SATA", "HDMI"], 1, "Bluetooth supports short-range wireless data and audio."],
      ["Which unit equals 1,024 bytes?", ["Kilobit", "Megabyte", "Kibibyte", "Gigabyte"], 2, "A kibibyte is 2¹⁰ bytes. The SI kilobyte is 1,000 bytes."],
      ["A read-only copy of important files stored separately is mainly useful for what?", ["Increasing CPU speed", "Reducing screen glare", "Amplifying a signal", "Recovering lost data"], 3, "A separate backup helps restore files after data loss."],
      ["What does HTTPS add to a normal HTTP connection?", ["TLS encryption and server authentication", "Extra storage space", "An automatic data backup", "A stronger Wi-Fi radio"], 0, "HTTPS uses TLS to protect data in transit and authenticate the server."]
    ],
    environment: [
      ["Which instrument is commonly used to remove fine particles from flue gas using electric charge?", ["Aeration tank", "Electrostatic precipitator", "Cooling tower", "Chlorinator"], 1, "Charged particles are attracted to collecting electrodes."],
      ["Which pollutant reduces the oxygen-carrying capacity of blood by binding to haemoglobin?", ["Carbon dioxide", "Nitrogen", "Carbon monoxide", "Ozone"], 2, "Carbon monoxide forms carboxyhaemoglobin, reducing oxygen transport."],
      ["What does high biochemical oxygen demand (BOD) generally indicate in a water sample?", ["Low microbial activity always", "High dissolved oxygen by definition", "Absence of organic matter", "High biodegradable organic pollution"], 3, "Microbes consume dissolved oxygen as they decompose biodegradable material."],
      ["Excess nitrate and phosphate entry into a lake can trigger which process?", ["Eutrophication", "Desalination", "Sedimentation only", "Distillation"], 0, "Nutrient enrichment promotes algal growth and may deplete oxygen as biomass decays."],
      ["Which layer of the atmosphere contains most of the protective ozone layer?", ["Troposphere", "Stratosphere", "Mesosphere", "Thermosphere"], 1, "Stratospheric ozone absorbs much of the Sun’s harmful ultraviolet radiation."],
      ["What does the designation PM2.5 refer to?", ["Particles of mass 2.5 g", "Particles travelling at 2.5 m/s", "Particulate matter of aerodynamic diameter up to 2.5 µm", "Particles larger than 2.5 mm"], 2, "The number refers to aerodynamic diameter in micrometres."],
      ["Which international agreement addresses ozone-depleting substances?", ["Ramsar Convention", "Paris Agreement", "Basel Convention", "Montreal Protocol"], 3, "The Montreal Protocol phases out the production and consumption of controlled ozone-depleting substances."],
      ["Which is a secondary air pollutant formed through photochemical reactions?", ["Ground-level ozone", "Primary fly ash", "Directly emitted carbon monoxide", "Soot from a flame"], 0, "Sunlight drives reactions involving nitrogen oxides and volatile organic compounds to form ozone."],
      ["In a conventional sewage treatment plant, primary settling mainly removes what?", ["Dissolved salts", "Settleable suspended solids", "All pathogens", "Dissolved nitrogen gas"], 1, "Gravity settling removes solids that sink as primary sludge."],
      ["Which practice recovers nutrients from biodegradable kitchen waste?", ["Open burning", "Dumping into a drain", "Composting", "Mixing it with batteries"], 2, "Composting decomposes organic material into a soil amendment."],
      ["Which gas is a major combustible constituent of biogas?", ["Oxygen", "Nitrogen", "Carbon dioxide", "Methane"], 3, "Anaerobic digestion produces biogas containing methane and carbon dioxide."],
      ["Which unit is commonly used for sound pressure level?", ["Decibel", "Pascal-second", "Watt-hour", "Weber"], 0, "Sound pressure level is expressed in decibels relative to a reference pressure."],
      ["Which pair contributes substantially to acid rain?", ["Oxygen and argon", "Sulfur dioxide and nitrogen oxides", "Hydrogen and helium", "Methane and neon"], 1, "These gases can form sulfuric and nitric acids in the atmosphere."],
      ["Increasing concentration of a persistent pollutant at higher trophic levels is called what?", ["Evapotranspiration", "Bioremediation", "Biomagnification", "Nitrification"], 2, "Predators accumulate pollutants through their prey, raising concentrations along a food chain."],
      ["Which action best supports groundwater recharge where local soil and water quality permit it?", ["Paving all open land", "Sending all runoff to the sea", "Removing vegetation", "Using a filtered rainwater recharge pit"], 3, "A recharge pit lets suitably filtered rainwater infiltrate into the ground."]
    ]
  };
  window.COMMON_BANK = Object.entries(groups).flatMap(([section, rows]) =>
    rows.map(([title, options, key, note], index) => ({
      id: section + "-" + String(index + 1).padStart(2, "0"),
      section, subject: section, title, options, key, note, source: "Original practice"
    })));
})();

