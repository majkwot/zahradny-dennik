import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

type Note = { id: string; text: string; date: string; kind: "care" | "note" };
type Plant = {
  id: string;
  name: string;
  species: string;
  place: string;
  waterEveryDays: number;
  wateredAt: string;
  notes: Note[];
};
type Member = { name: string; role: "admin" | "member" };
type Garden = {
  id: string;
  code: string;
  name: string;
  place: string;
  owner: string;
  myName: string;
  members: Member[];
  plants: Plant[];
};
type Page = "home" | "newGarden" | "join" | "garden" | "newPlant" | "plant";
type GardenTab = "plants" | "tasks" | "info";

const KEY = "zahradny-dennik-data-v1";
const C = {
  forest: "#315847",
  deep: "#203D31",
  leaf: "#718C60",
  soft: "#DCE7CC",
  cream: "#F6F4EA",
  paper: "#FFFFFF",
  ink: "#26392E",
  muted: "#7D897D",
  line: "#E6E7DC",
  gold: "#D79B4B",
  rose: "#E8DDD3",
};

const now = new Date();
const ago = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
const sampleGardens: Garden[] = [
  {
    id: "garden-balcony",
    code: "ZELENY",
    name: "Balkón plný života",
    place: "Bratislava · Staré Mesto",
    owner: "Nina",
    myName: "Alex",
    members: [
      { name: "Nina", role: "admin" },
      { name: "Alex", role: "member" },
      { name: "Marek", role: "member" },
    ],
    plants: [
      {
        id: "plant-1",
        name: "Bazalka",
        species: "Ocimum basilicum",
        place: "Kuchynské okno",
        waterEveryDays: 2,
        wateredAt: ago(2),
        notes: [{ id: "note-1", text: "Presadená do väčšieho kvetináča.", date: ago(8), kind: "note" }],
      },
      {
        id: "plant-2",
        name: "Monstera",
        species: "Monstera deliciosa",
        place: "Obývačka",
        waterEveryDays: 7,
        wateredAt: ago(4),
        notes: [{ id: "note-2", text: "Objavil sa nový list!", date: ago(3), kind: "note" }],
      },
      {
        id: "plant-3",
        name: "Rozmarín",
        species: "Salvia rosmarinus",
        place: "Balkón",
        waterEveryDays: 5,
        wateredAt: ago(6),
        notes: [],
      },
    ],
  },
  {
    id: "garden-school",
    code: "SKOLSKA",
    name: "Školská záhradka",
    place: "Základná škola · dvor",
    owner: "Alex",
    myName: "Alex",
    members: [{ name: "Alex", role: "admin" }, { name: "Zuzka", role: "member" }],
    plants: [
      {
        id: "plant-4",
        name: "Paradajky",
        species: "Solanum lycopersicum",
        place: "Vyhradený záhon",
        waterEveryDays: 1,
        wateredAt: ago(1),
        notes: [],
      },
    ],
  },
];

const plantMarks = ["✿", "❋", "❧", "✤", "♧", "❀"];

function codeFor(gardens: Garden[]) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  do {
    code = Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  } while (gardens.some((garden) => garden.code === code));
  return code;
}

function daysSince(value: string) {
  return Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000);
}

function needsWater(plant: Plant) {
  return daysSince(plant.wateredAt) >= plant.waterEveryDays;
}

function dateText(value: string) {
  return new Date(value).toLocaleDateString("sk-SK", { day: "numeric", month: "long" });
}

function Button({
  title,
  onPress,
  secondary = false,
  small = false,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  small?: boolean;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.button, secondary && styles.buttonSecondary, small && styles.buttonSmall, pressed && styles.pressed]}>
      <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{title}</Text>
    </Pressable>
  );
}

function Input({
  label,
  value,
  onChangeText,
  placeholder,
  maxLength,
  autoCapitalize = "sentences",
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  maxLength?: number;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#A0AAA0"
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        maxLength={maxLength}
        style={styles.input}
      />
    </View>
  );
}

function Header({ title, back, action, onAction }: { title: string; back: () => void; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.header}>
      <Pressable onPress={back} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable>
      <Text numberOfLines={1} style={styles.headerTitle}>{title}</Text>
      {action ? <Pressable onPress={onAction} style={styles.headerAction}><Text style={styles.headerActionText}>{action}</Text></Pressable> : <View style={styles.headerSpacer} />}
    </View>
  );
}

export default function App() {
  const [gardens, setGardens] = useState<Garden[]>(sampleGardens);
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState<Page>("home");
  const [activeGardenId, setActiveGardenId] = useState(sampleGardens[0].id);
  const [activePlantId, setActivePlantId] = useState("");
  const [tab, setTab] = useState<GardenTab>("plants");
  const [gardenName, setGardenName] = useState("");
  const [gardenPlace, setGardenPlace] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [nickname, setNickname] = useState("");
  const [joinTarget, setJoinTarget] = useState<Garden | null>(null);
  const [plantName, setPlantName] = useState("");
  const [plantSpecies, setPlantSpecies] = useState("");
  const [plantPlace, setPlantPlace] = useState("");
  const [waterDays, setWaterDays] = useState("3");
  const [noteText, setNoteText] = useState("");

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        if (saved) setGardens(JSON.parse(saved) as Garden[]);
      })
      .catch(() => Alert.alert("Denník sa nepodarilo načítať", "Skús aplikáciu znova spustiť."))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(KEY, JSON.stringify(gardens)).catch(() =>
      Alert.alert("Úložisko je plné", "Odstráň niektoré záznamy a skús to znova."),
    );
  }, [gardens, ready]);

  useEffect(() => {
    const handleUrl = (url: string | null) => {
      const code = url?.match(/zahradnydennik:\/\/join\/([A-Z0-9]+)/i)?.[1];
      if (code) {
        setJoinCode(code.toUpperCase());
        setJoinTarget(null);
        setPage("join");
      }
    };
    Linking.getInitialURL().then(handleUrl).catch(() => undefined);
    const listener = Linking.addEventListener("url", ({ url }) => handleUrl(url));
    return () => listener.remove();
  }, []);

  const garden = gardens.find((item) => item.id === activeGardenId) ?? null;
  const plant = garden?.plants.find((item) => item.id === activePlantId) ?? null;
  const saveGarden = (id: string, update: (garden: Garden) => Garden) => {
    setGardens((items) => items.map((item) => item.id === id ? update(item) : item));
  };

  const openGarden = (item: Garden) => {
    setActiveGardenId(item.id);
    setTab("plants");
    setPage("garden");
  };

  const createGarden = () => {
    if (!gardenName.trim()) return Alert.alert("Chýba názov", "Pomenuj svoju záhradku.");
    const user = nickname.trim() || "Ja";
    const item: Garden = {
      id: `${Date.now()}`,
      code: codeFor(gardens),
      name: gardenName.trim(),
      place: gardenPlace.trim() || "Moja záhrada",
      owner: user,
      myName: user,
      members: [{ name: user, role: "admin" }],
      plants: [],
    };
    setGardens((items) => [item, ...items]);
    setGardenName("");
    setGardenPlace("");
    openGarden(item);
  };

  const lookUpGarden = () => {
    const found = gardens.find((item) => item.code === joinCode.replace(/\s/g, "").toUpperCase());
    if (!found) return Alert.alert("Záhradka sa nenašla", "Skontroluj pozývací kód.");
    setJoinTarget(found);
  };

  const joinGarden = () => {
    const name = nickname.trim();
    if (!name) return Alert.alert("Doplň prezývku", "Zadaj meno, pod ktorým ťa ostatní uvidia.");
    if (!joinTarget) return;
    const occupied = joinTarget.members.some((member) => member.name.toLowerCase() === name.toLowerCase());
    if (occupied) return Alert.alert("Meno je obsadené", "Vyber si inú prezývku.");
    const updated = { ...joinTarget, myName: name, members: [...joinTarget.members, { name, role: "member" as const }] };
    setGardens((items) => items.map((item) => item.id === updated.id ? updated : item));
    setNickname("");
    setJoinTarget(null);
    openGarden(updated);
  };

  const waterPlant = (target: Plant) => {
    if (!garden) return;
    const wateredAt = new Date().toISOString();
    saveGarden(garden.id, (item) => ({
      ...item,
      plants: item.plants.map((entry) => entry.id === target.id
        ? { ...entry, wateredAt, notes: [{ id: `${Date.now()}`, text: `${item.myName} polial/a rastlinu.`, date: wateredAt, kind: "care" }, ...entry.notes] }
        : entry),
    }));
  };

  const createPlant = () => {
    if (!garden) return;
    if (!plantName.trim()) return Alert.alert("Chýba názov", "Pomenuj rastlinu.");
    const every = Number(waterDays);
    if (!Number.isInteger(every) || every < 1 || every > 60) return Alert.alert("Neplatný interval", "Zadaj počet dní od 1 do 60.");
    const created: Plant = {
      id: `${Date.now()}`,
      name: plantName.trim(),
      species: plantSpecies.trim() || "Druh zatiaľ neznámy",
      place: plantPlace.trim() || "Záhradka",
      waterEveryDays: every,
      wateredAt: new Date().toISOString(),
      notes: [],
    };
    saveGarden(garden.id, (item) => ({ ...item, plants: [created, ...item.plants] }));
    setPlantName("");
    setPlantSpecies("");
    setPlantPlace("");
    setWaterDays("3");
    setPage("garden");
  };

  const addNote = () => {
    if (!garden || !plant || !noteText.trim()) return;
    const entry: Note = { id: `${Date.now()}`, text: `${garden.myName}: ${noteText.trim()}`, date: new Date().toISOString(), kind: "note" };
    saveGarden(garden.id, (item) => ({ ...item, plants: item.plants.map((it) => it.id === plant.id ? { ...it, notes: [entry, ...it.notes] } : it) }));
    setNoteText("");
  };

  const shareGarden = async () => {
    if (!garden) return;
    try {
      await Share.share({ message: `Pridaj sa do záhradky „${garden.name}“ v aplikácii Záhradný denník. Pozývací kód: ${garden.code}` });
    } catch {
      Alert.alert("Zdieľanie sa nepodarilo", "Skús to znova.");
    }
  };

  const backHome = () => {
    setPage("home");
    setJoinTarget(null);
  };

  if (!ready) {
    return <SafeAreaView style={styles.loading}><Text style={styles.sprout}>❧</Text><Text style={styles.loadingText}>Otváram záhradný denník…</Text></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      {page === "home" && (
        <ScrollView contentContainerStyle={styles.home}>
          <View style={styles.top}>
            <View style={styles.brandIcon}><Text style={styles.brandIconText}>❧</Text></View>
            <View style={{ flex: 1 }}><Text style={styles.brand}>Záhradný denník</Text><Text style={styles.brandSub}>Rast spolu, deň po dni.</Text></View>
            <View style={styles.avatar}><Text style={styles.avatarText}>{(nickname || "A").slice(0, 1).toUpperCase()}</Text></View>
          </View>
          <View style={styles.hero}>
            <Text style={styles.heroKicker}>TVOJA ZELENÁ OÁZA</Text>
            <Text style={styles.heroTitle}>Trochu starostlivosti.{`\n`}Veľa života.</Text>
            <Text style={styles.heroCopy}>Maj prehľad o rastlinách, úlohách a malých pokrokoch.</Text>
            <View style={styles.heroActions}>
              <Button title="+ Nová záhradka" onPress={() => setPage("newGarden")} />
              <Button title="Pozývací kód" secondary onPress={() => { setJoinCode(""); setJoinTarget(null); setPage("join"); }} />
            </View>
            <Text style={styles.heroLeaf}>❋</Text>
          </View>
          <View style={styles.sectionRow}>
            <View><Text style={styles.sectionTitle}>Moje záhradky</Text><Text style={styles.subtle}>{gardens.length} zelené {gardens.length === 1 ? "miesto" : "miesta"}</Text></View>
            <Text style={styles.smallSprout}>✿</Text>
          </View>
          {gardens.map((item, index) => {
            const due = item.plants.filter(needsWater).length;
            return (
              <Pressable key={item.id} onPress={() => openGarden(item)} style={({ pressed }) => [styles.gardenCard, pressed && styles.pressed]}>
                <View style={[styles.gardenArt, index % 2 ? styles.gardenArtAlt : null]}>
                  <Text style={styles.gardenArtMark}>{index % 2 ? "♧" : "❧"}</Text>
                  <View style={styles.gardenBadge}><Text style={styles.gardenBadgeText}>{item.owner === item.myName ? "SPRÁVCA" : "ČLEN"}</Text></View>
                  <Text style={styles.gardenArtLine}>✳  ✿  ❋</Text>
                </View>
                <View style={styles.gardenCardBody}>
                  <Text style={styles.gardenName}>{item.name}</Text>
                  <Text style={styles.gardenPlace}>⌖  {item.place}</Text>
                  <View style={styles.cardFooter}>
                    <Text style={styles.plantCount}>♧  {item.plants.length} {item.plants.length === 1 ? "rastlina" : "rastlín"}  ·  {item.members.length} členovia</Text>
                    <Text style={styles.arrow}>↗</Text>
                  </View>
                  {due > 0 && <View style={styles.dueStrip}><Text style={styles.dueDot}>●</Text><Text style={styles.dueText}>{due} {due === 1 ? "rastlina čaká" : "rastliny čakajú"} na zálievku</Text></View>}
                </View>
              </Pressable>
            );
          })}
          <View style={styles.tip}><Text style={styles.tipStar}>✦</Text><View><Text style={styles.tipTitle}>Drobné kroky robia džungľu.</Text><Text style={styles.tipText}>Zaznamenaj polievanie a už naň nezabudneš.</Text></View></View>
          <Text style={styles.footer}>NECH SA TI ZELENÁ</Text>
        </ScrollView>
      )}

      {page === "newGarden" && (
        <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Header title="Nová záhradka" back={backHome} />
          <ScrollView contentContainerStyle={styles.form}>
            <Text style={styles.formTitle}>Vytvor priestor,{`\n`}kde rastie život.</Text>
            <Input label="NÁZOV ZÁHRADKY" value={gardenName} onChangeText={setGardenName} placeholder="napr. Bylinkový balkón" maxLength={60} />
            <Input label="MIESTO (VOLITEĽNÉ)" value={gardenPlace} onChangeText={setGardenPlace} placeholder="napr. Terasa alebo školský dvor" maxLength={80} />
            <Input label="TVOJE MENO" value={nickname} onChangeText={setNickname} placeholder="Ako ťa uvidia ostatní?" maxLength={30} />
            <View style={styles.hint}><Text style={styles.hintIcon}>✦</Text><Text style={styles.hintText}>Po vytvorení môžeš pozvať ďalších cez kód alebo QR.</Text></View>
            <Button title="Vytvoriť záhradku  →" onPress={createGarden} />
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {page === "join" && (
        <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Header title={joinTarget ? "Pridať sa" : "Pozvánka do záhradky"} back={() => joinTarget ? setJoinTarget(null) : backHome()} />
          <ScrollView contentContainerStyle={styles.form}>
            {!joinTarget ? (
              <>
                <View style={styles.joinMark}><Text style={styles.joinMarkText}>♧</Text></View>
                <Text style={styles.formTitle}>Záhradka rastie{`\n`}lepšie spoločne.</Text>
                <Input label="POZÝVACÍ KÓD" value={joinCode} onChangeText={(text) => setJoinCode(text.toUpperCase())} placeholder="napr. ZELENY" maxLength={6} autoCapitalize="characters" />
                <Button title="Nájsť záhradku  →" onPress={lookUpGarden} />
                <Text style={styles.smallNote}>Zadaj kód, ktorý ti poslal správca záhradky.</Text>
              </>
            ) : (
              <>
                <Text style={styles.heroKicker}>POZVÁNKA PRIJATÁ</Text>
                <Text style={styles.formTitle}>{joinTarget.name}</Text>
                <Text style={styles.gardenPlace}>⌖  {joinTarget.place}</Text>
                <Input label="TVOJE MENO" value={nickname} onChangeText={setNickname} placeholder="Ako ťa uvidia ostatní?" maxLength={30} />
                <Button title="Pridať sa k záhradke  →" onPress={joinGarden} />
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {page === "garden" && garden && (
        <View style={styles.page}>
          <Header title={garden.name} back={backHome} action="•••" onAction={() => setTab("info")} />
          <View style={styles.gardenHeader}>
            <Text style={styles.gardenHeaderKicker}>⌖  {garden.place}</Text>
            <Text style={styles.gardenHeaderTitle}>{garden.name}</Text>
            <Text style={styles.gardenHeaderText}>{garden.plants.length} rastlín · {garden.members.length} členovia</Text>
            <View style={styles.headerLeaves}><Text style={styles.headerLeavesText}>❧  ✿  ♧</Text></View>
          </View>
          <View style={styles.tabs}>
            {(["plants", "tasks", "info"] as GardenTab[]).map((value) => (
              <Pressable key={value} onPress={() => setTab(value)} style={[styles.tab, tab === value && styles.tabActive]}>
                <Text style={[styles.tabText, tab === value && styles.tabTextActive]}>{value === "plants" ? "Rastliny" : value === "tasks" ? "Starostlivosť" : "Záhradka"}</Text>
              </Pressable>
            ))}
          </View>
          {tab === "plants" && (
            <ScrollView contentContainerStyle={styles.content}>
              <View style={styles.sectionRow}>
                <View><Text style={styles.sectionTitle}>Tvoje rastliny</Text><Text style={styles.subtle}>Každá má svoj vlastný rytmus.</Text></View>
                <Pressable onPress={() => setPage("newPlant")} style={styles.addButton}><Text style={styles.addButtonText}>＋</Text></Pressable>
              </View>
              {garden.plants.length ? garden.plants.map((item, index) => (
                <View key={item.id} style={styles.plantCard}>
                  <Pressable onPress={() => { setActivePlantId(item.id); setPage("plant"); }} style={styles.plantMain}>
                    <View style={[styles.plantIcon, index % 2 ? styles.plantIconAlt : null]}><Text style={styles.plantIconText}>{plantMarks[index % plantMarks.length]}</Text></View>
                    <View style={styles.plantCopy}>
                      <Text style={styles.plantName}>{item.name}</Text>
                      <Text style={styles.species}>{item.species}</Text>
                      <Text style={styles.gardenPlace}>⌖  {item.place}</Text>
                    </View>
                    <Text style={styles.plantArrow}>›</Text>
                  </Pressable>
                  <View style={styles.plantFooter}>
                    <Text style={[styles.waterStatus, needsWater(item) && styles.waterStatusDue]}>{needsWater(item) ? "●  Čaká na vodu" : `Zaliate ${daysSince(item.wateredAt) === 0 ? "dnes" : `pred ${daysSince(item.wateredAt)} dňami`}`}</Text>
                    <Pressable onPress={() => waterPlant(item)} style={styles.waterButton}><Text style={styles.waterButtonText}>＋ Poliať</Text></Pressable>
                  </View>
                </View>
              )) : (
                <View style={styles.empty}><Text style={styles.emptyMark}>❧</Text><Text style={styles.emptyTitle}>Zatiaľ tu nič nerastie</Text><Text style={styles.subtle}>Pridaj prvú rastlinu do svojej záhradky.</Text><Button title="Pridať rastlinu" onPress={() => setPage("newPlant")} small /></View>
              )}
            </ScrollView>
          )}
          {tab === "tasks" && (
            <ScrollView contentContainerStyle={styles.content}>
              <Text style={styles.sectionTitle}>Čo potrebuje pozornosť?</Text>
              <Text style={styles.subtle}>Jednoduchý prehľad najbližšej starostlivosti.</Text>
              {garden.plants.map((item) => (
                <View key={item.id} style={styles.taskCard}>
                  <View style={[styles.taskIcon, needsWater(item) && styles.taskIconDue]}><Text style={styles.taskIconText}>{needsWater(item) ? "!" : "✓"}</Text></View>
                  <View style={styles.taskCopy}><Text style={styles.taskTitle}>Poliať {item.name}</Text><Text style={styles.taskText}>{needsWater(item) ? `Zalievaná pred ${daysSince(item.wateredAt)} dňami · každých ${item.waterEveryDays} dní` : `Ďalšia zálievka približne o ${Math.max(1, item.waterEveryDays - daysSince(item.wateredAt))} dní`}</Text></View>
                  <Pressable onPress={() => waterPlant(item)} style={styles.taskDone}><Text style={styles.taskDoneText}>✓</Text></Pressable>
                </View>
              ))}
              {garden.plants.length === 0 && <View style={styles.empty}><Text style={styles.emptyMark}>☀</Text><Text style={styles.emptyTitle}>Zatiaľ žiadne úlohy</Text><Text style={styles.subtle}>Najskôr pridaj rastlinu.</Text></View>}
              <Text style={styles.disclaimer}>Termíny zálievky sú orientačné. Všímaj si potreby každej rastliny.</Text>
            </ScrollView>
          )}
          {tab === "info" && (
            <ScrollView contentContainerStyle={styles.content}>
              <View style={styles.inviteCard}>
                <Text style={styles.inviteKicker}>POZVI NIEKOHO DO ZÁHRADKY</Text>
                <Text style={styles.inviteTitle}>Starostlivosť{`\n`}chutí lepšie spolu.</Text>
                <View style={styles.qrBox}><QRCode value={`zahradnydennik://join/${garden.code}`} size={150} color={C.deep} backgroundColor="#FFFFFF" /></View>
                <Text style={styles.codeCaption}>POZÝVACÍ KÓD</Text>
                <Text style={styles.inviteCode}>{garden.code}</Text>
                <Button title="Zdieľať pozvánku" onPress={shareGarden} />
              </View>
              <View style={styles.memberHeading}><Text style={styles.sectionTitle}>Záhradná partia</Text><Text style={styles.subtle}>{garden.members.length} členovia</Text></View>
              {garden.members.map((member, index) => (
                <View key={`${member.name}-${index}`} style={styles.member}>
                  <View style={[styles.memberAvatar, index % 2 ? styles.memberAvatarAlt : null]}><Text style={styles.memberAvatarText}>{member.name.slice(0, 1).toUpperCase()}</Text></View>
                  <View style={{ flex: 1 }}><Text style={styles.memberName}>{member.name}</Text><Text style={styles.subtle}>{member.role === "admin" ? "Správca" : "Člen"}</Text></View>
                  {member.role === "admin" && <Text style={styles.adminTag}>SPRÁVCA</Text>}
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      {page === "newPlant" && garden && (
        <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Header title="Nová rastlina" back={() => setPage("garden")} />
          <ScrollView contentContainerStyle={styles.form}>
            <Text style={styles.formTitle}>Pridaj nového{`\n`}zeleného parťáka.</Text>
            <Input label="MENO RASTLINY" value={plantName} onChangeText={setPlantName} placeholder="napr. Fikus" maxLength={50} />
            <Input label="DRUH (VOLITEĽNÉ)" value={plantSpecies} onChangeText={setPlantSpecies} placeholder="napr. Ficus elastica" maxLength={60} />
            <Input label="KDE JU NÁJDEME?" value={plantPlace} onChangeText={setPlantPlace} placeholder="napr. Obývačka, ľavý parapet" maxLength={60} />
            <Input label="POLIEVAŤ KAŽDÝCH (DNI)" value={waterDays} onChangeText={setWaterDays} placeholder="3" maxLength={2} autoCapitalize="none" />
            <View style={styles.hint}><Text style={styles.hintIcon}>☀</Text><Text style={styles.hintText}>Interval je len pripomienka. Uprav ho podľa podmienok a ročného obdobia.</Text></View>
            <Button title="Pridať do záhradky  →" onPress={createPlant} />
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {page === "plant" && garden && plant && (
        <View style={styles.page}>
          <Header title={plant.name} back={() => setPage("garden")} />
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.plantDetailHero}>
              <Text style={styles.detailPlantMark}>❧</Text>
              <Text style={styles.detailPlantName}>{plant.name}</Text>
              <Text style={styles.detailSpecies}>{plant.species}</Text>
              <Text style={styles.detailPlace}>⌖  {plant.place}</Text>
              <Text style={[styles.detailStatus, needsWater(plant) && styles.detailStatusDue]}>{needsWater(plant) ? "Čaká na zálievku" : `Zaliata ${daysSince(plant.wateredAt) === 0 ? "dnes" : `pred ${daysSince(plant.wateredAt)} dňami`}`}</Text>
              <Button title="＋  Poliať teraz" onPress={() => waterPlant(plant)} />
            </View>
            <View style={styles.historyHeading}><Text style={styles.sectionTitle}>Zápisky a starostlivosť</Text><Text style={styles.subtle}>{plant.notes.length} záznamov</Text></View>
            <View style={styles.noteInputRow}>
              <TextInput value={noteText} onChangeText={setNoteText} placeholder="Pridaj krátky zápis…" placeholderTextColor="#9AA49A" style={styles.noteInput} maxLength={140} />
              <Pressable onPress={addNote} style={styles.noteAdd}><Text style={styles.noteAddText}>＋</Text></Pressable>
            </View>
            {plant.notes.map((note) => (
              <View key={note.id} style={styles.historyRow}>
                <View style={[styles.historyDot, note.kind === "care" && styles.historyDotCare]} />
                <View style={styles.historyText}><Text style={styles.historyEntry}>{note.text}</Text><Text style={styles.historyDate}>{dateText(note.date)}</Text></View>
              </View>
            ))}
            {!plant.notes.length && <Text style={styles.emptyHistory}>Zatiaľ bez zápiskov. Pridaj prvú poznámku alebo rastlinu polej.</Text>}
          </ScrollView>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.cream },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.cream },
  sprout: { color: C.leaf, fontSize: 56 },
  loadingText: { marginTop: 10, color: C.muted, fontSize: 14 },
  home: { paddingHorizontal: 21, paddingBottom: 38 },
  top: { height: 72, flexDirection: "row", alignItems: "center", gap: 11 },
  brandIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: C.forest, alignItems: "center", justifyContent: "center" },
  brandIconText: { color: "#FFFFFF", fontSize: 27 },
  brand: { color: C.ink, fontSize: 16, fontWeight: "800" },
  brandSub: { color: C.muted, fontSize: 11, marginTop: 2 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
  avatarText: { color: C.forest, fontWeight: "800" },
  hero: { minHeight: 263, borderRadius: 27, padding: 22, backgroundColor: C.forest, justifyContent: "center", overflow: "hidden" },
  heroKicker: { color: "#D4E1C5", fontSize: 9, fontWeight: "800", letterSpacing: 1.8 },
  heroTitle: { color: "#FFFDF5", fontSize: 31, lineHeight: 36, fontWeight: "800", marginTop: 13, letterSpacing: -0.5 },
  heroCopy: { color: "#DFE7DA", fontSize: 12, lineHeight: 18, marginTop: 9, maxWidth: 250 },
  heroActions: { flexDirection: "row", gap: 8, marginTop: 18, flexWrap: "wrap" },
  heroLeaf: { position: "absolute", right: 3, top: 21, color: "rgba(255,255,255,0.12)", fontSize: 117 },
  button: { minHeight: 47, borderRadius: 14, backgroundColor: C.gold, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  buttonSecondary: { backgroundColor: "#FFFFFF" },
  buttonSmall: { minHeight: 39, alignSelf: "center", marginTop: 14 },
  buttonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  buttonTextSecondary: { color: C.forest },
  pressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 26, marginBottom: 13 },
  sectionTitle: { color: C.ink, fontSize: 19, fontWeight: "800", letterSpacing: -0.3 },
  subtle: { color: C.muted, fontSize: 11, marginTop: 4 },
  smallSprout: { color: C.leaf, fontSize: 26 },
  gardenCard: { backgroundColor: C.paper, borderRadius: 20, overflow: "hidden", marginBottom: 13, borderWidth: 1, borderColor: "#EAECE3" },
  gardenArt: { height: 112, backgroundColor: "#8EA17B", overflow: "hidden", justifyContent: "space-between", padding: 14 },
  gardenArtAlt: { backgroundColor: "#A7A985" },
  gardenArtMark: { position: "absolute", color: "rgba(255,255,255,0.22)", fontSize: 125, right: 13, bottom: -34 },
  gardenBadge: { backgroundColor: "rgba(255,255,255,0.9)", borderRadius: 17, alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6 },
  gardenBadgeText: { color: C.forest, fontSize: 8, fontWeight: "800", letterSpacing: 1.1 },
  gardenArtLine: { color: "rgba(255,255,255,0.68)", fontSize: 20, letterSpacing: 8 },
  gardenCardBody: { padding: 15 },
  gardenName: { color: C.ink, fontSize: 18, fontWeight: "800" },
  gardenPlace: { color: C.muted, fontSize: 11, marginTop: 5 },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderColor: C.line, marginTop: 12, paddingTop: 10 },
  plantCount: { color: C.muted, fontSize: 10 },
  arrow: { color: C.forest, fontSize: 18, fontWeight: "800" },
  dueStrip: { flexDirection: "row", gap: 7, alignItems: "center", backgroundColor: "#F8F1E4", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, marginTop: 11 },
  dueDot: { color: C.gold, fontSize: 8 },
  dueText: { color: "#866638", fontSize: 10, fontWeight: "700" },
  tip: { backgroundColor: C.soft, padding: 14, borderRadius: 16, flexDirection: "row", gap: 11, alignItems: "center", marginTop: 6 },
  tipStar: { color: C.forest, fontSize: 21 },
  tipTitle: { color: C.ink, fontSize: 12, fontWeight: "800" },
  tipText: { color: "#687967", fontSize: 10, marginTop: 4 },
  footer: { color: "#9DA79B", textAlign: "center", fontSize: 8, letterSpacing: 1.6, marginTop: 25 },
  page: { flex: 1, backgroundColor: C.cream },
  header: { height: 57, flexDirection: "row", alignItems: "center", paddingHorizontal: 17, borderBottomWidth: 1, borderColor: C.line },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  backText: { color: C.ink, fontSize: 31, lineHeight: 35, marginTop: -4 },
  headerTitle: { flex: 1, textAlign: "center", color: C.ink, fontSize: 15, fontWeight: "800", paddingHorizontal: 8 },
  headerAction: { width: 38, alignItems: "center" },
  headerActionText: { color: C.forest, letterSpacing: 1, fontWeight: "800" },
  headerSpacer: { width: 38 },
  form: { padding: 22, paddingBottom: 45 },
  formTitle: { color: C.ink, fontSize: 27, lineHeight: 33, fontWeight: "800", marginVertical: 22 },
  inputGroup: { marginBottom: 18 },
  label: { color: C.muted, fontSize: 9, fontWeight: "800", letterSpacing: 1.4, marginBottom: 8 },
  input: { height: 51, borderRadius: 13, borderWidth: 1, borderColor: C.line, backgroundColor: "#FFFFFF", paddingHorizontal: 14, color: C.ink, fontSize: 13 },
  hint: { flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: C.soft, padding: 13, borderRadius: 13, marginBottom: 19 },
  hintIcon: { color: C.forest, fontSize: 17 },
  hintText: { flex: 1, color: C.forest, fontSize: 11, lineHeight: 16 },
  joinMark: { width: 88, height: 88, borderRadius: 30, backgroundColor: C.soft, alignSelf: "center", alignItems: "center", justifyContent: "center", marginTop: 12, transform: [{ rotate: "-8deg" }] },
  joinMarkText: { fontSize: 48, color: C.forest },
  smallNote: { color: C.muted, textAlign: "center", fontSize: 11, marginTop: 16 },
  gardenHeader: { backgroundColor: C.forest, paddingHorizontal: 21, paddingTop: 18, paddingBottom: 18, overflow: "hidden" },
  gardenHeaderKicker: { color: "#D4E1C5", fontSize: 10, fontWeight: "700" },
  gardenHeaderTitle: { color: "#FFFFFF", fontSize: 24, fontWeight: "800", marginTop: 7 },
  gardenHeaderText: { color: "#DDE6D8", fontSize: 11, marginTop: 5 },
  headerLeaves: { position: "absolute", right: 10, bottom: -13 },
  headerLeavesText: { color: "rgba(255,255,255,0.17)", fontSize: 43, letterSpacing: 2 },
  tabs: { flexDirection: "row", backgroundColor: C.forest, paddingHorizontal: 16, gap: 6 },
  tab: { flex: 1, alignItems: "center", paddingVertical: 11, borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabActive: { borderBottomColor: C.gold },
  tabText: { color: "#B7C7B5", fontWeight: "700", fontSize: 11 },
  tabTextActive: { color: "#FFFFFF" },
  content: { padding: 19, paddingBottom: 45 },
  addButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: C.gold, alignItems: "center", justifyContent: "center" },
  addButtonText: { color: "#FFFFFF", fontSize: 25, marginTop: -2 },
  plantCard: { backgroundColor: "#FFFFFF", borderRadius: 17, marginBottom: 11, borderWidth: 1, borderColor: C.line, padding: 12 },
  plantMain: { flexDirection: "row", alignItems: "center" },
  plantIcon: { width: 53, height: 53, borderRadius: 17, backgroundColor: C.soft, alignItems: "center", justifyContent: "center", marginRight: 12 },
  plantIconAlt: { backgroundColor: "#EFE6D4" },
  plantIconText: { color: C.forest, fontSize: 28 },
  plantCopy: { flex: 1 },
  plantName: { color: C.ink, fontSize: 15, fontWeight: "800" },
  species: { color: C.leaf, fontSize: 10, fontStyle: "italic", marginTop: 3 },
  plantArrow: { color: C.muted, fontSize: 25, paddingHorizontal: 5 },
  plantFooter: { borderTopWidth: 1, borderColor: C.line, marginTop: 11, paddingTop: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  waterStatus: { color: C.leaf, fontSize: 10, fontWeight: "700" },
  waterStatusDue: { color: "#B47C33" },
  waterButton: { backgroundColor: C.forest, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  waterButtonText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800" },
  empty: { alignItems: "center", paddingVertical: 46 },
  emptyMark: { color: C.leaf, fontSize: 42, marginBottom: 8 },
  emptyTitle: { color: C.ink, fontSize: 15, fontWeight: "800", marginBottom: 4 },
  taskCard: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 12, marginTop: 10, flexDirection: "row", alignItems: "center" },
  taskIcon: { width: 36, height: 36, borderRadius: 13, backgroundColor: C.soft, alignItems: "center", justifyContent: "center", marginRight: 11 },
  taskIconDue: { backgroundColor: "#F7EBD7" },
  taskIconText: { color: C.forest, fontSize: 15, fontWeight: "800" },
  taskCopy: { flex: 1 },
  taskTitle: { color: C.ink, fontWeight: "800", fontSize: 12 },
  taskText: { color: C.muted, fontSize: 10, lineHeight: 15, marginTop: 4 },
  taskDone: { backgroundColor: C.forest, width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", marginLeft: 8 },
  taskDoneText: { color: "#FFFFFF", fontWeight: "800" },
  disclaimer: { color: C.muted, fontSize: 10, lineHeight: 15, marginTop: 20 },
  inviteCard: { backgroundColor: "#FFFFFF", borderRadius: 20, padding: 19, alignItems: "center", borderWidth: 1, borderColor: C.line },
  inviteKicker: { color: C.leaf, fontSize: 9, fontWeight: "800", letterSpacing: 1.4 },
  inviteTitle: { color: C.ink, fontSize: 24, lineHeight: 29, textAlign: "center", fontWeight: "800", marginTop: 9, marginBottom: 14 },
  qrBox: { borderWidth: 1, borderColor: C.line, borderRadius: 13, padding: 12, marginBottom: 13 },
  codeCaption: { color: C.muted, fontSize: 8, letterSpacing: 1.6, fontWeight: "800" },
  inviteCode: { color: C.forest, fontSize: 23, letterSpacing: 4, fontWeight: "900", marginVertical: 8 },
  memberHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 24, marginBottom: 9 },
  member: { flexDirection: "row", alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 14, padding: 10, marginTop: 7 },
  memberAvatar: { width: 38, height: 38, borderRadius: 13, backgroundColor: C.soft, alignItems: "center", justifyContent: "center", marginRight: 10 },
  memberAvatarAlt: { backgroundColor: C.rose },
  memberAvatarText: { color: C.forest, fontWeight: "800", fontSize: 14 },
  memberName: { color: C.ink, fontSize: 12, fontWeight: "800" },
  adminTag: { color: C.leaf, fontSize: 8, fontWeight: "900", letterSpacing: 1 },
  plantDetailHero: { backgroundColor: C.forest, alignItems: "center", padding: 23, borderRadius: 21 },
  detailPlantMark: { color: "#D4E1C5", fontSize: 51 },
  detailPlantName: { color: "#FFFFFF", fontSize: 25, fontWeight: "800", marginTop: 4 },
  detailSpecies: { color: "#D4E1C5", fontSize: 11, fontStyle: "italic", marginTop: 5 },
  detailPlace: { color: "#E0E7D9", fontSize: 11, marginTop: 7, marginBottom: 14 },
  detailStatus: { color: "#DCE7CC", fontSize: 11, fontWeight: "700", marginBottom: 13 },
  detailStatusDue: { color: "#F4C878" },
  historyHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 23, marginBottom: 11 },
  noteInputRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  noteInput: { flex: 1, height: 45, borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: "#FFFFFF", paddingHorizontal: 12, fontSize: 11, color: C.ink },
  noteAdd: { width: 45, borderRadius: 12, backgroundColor: C.forest, alignItems: "center", justifyContent: "center" },
  noteAddText: { color: "#FFFFFF", fontSize: 23 },
  historyRow: { flexDirection: "row", gap: 11, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line },
  historyDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.gold, marginTop: 4 },
  historyDotCare: { backgroundColor: C.leaf },
  historyText: { flex: 1 },
  historyEntry: { color: C.ink, fontSize: 11, lineHeight: 17 },
  historyDate: { color: C.muted, fontSize: 9, marginTop: 4 },
  emptyHistory: { color: C.muted, fontSize: 11, lineHeight: 17, marginTop: 8 },
});
