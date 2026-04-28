import { useState, useMemo } from "react";
import {
  Plus,
  Minus,
  X,
  Trash2,
  ArrowLeft,
  ShoppingCart,
  History,
  Receipt,
  ChevronRight,
  Users,
  Coffee,
  Beer,
  UtensilsCrossed,
  CheckCircle2,
  Wine,
} from "lucide-react";

/* =========================================================
 *  メニューデータ（添付メニュー画像から読み取り）
 * ========================================================= */
const MENU = {
  omurice: [
    { id: "sake-mayo", name: "さけマヨ", price: 1100, badge: "No.1" },
    { id: "mentai-mayo", name: "めんたいマヨ", price: 1100, badge: "No.2" },
    { id: "kinoko-mayo", name: "和風きのこ", price: 1100 },
    { id: "spicy", name: "スパイシー", price: 1100 },
    { id: "kimchi", name: "キムチ", price: 1050 },
    { id: "takana", name: "たかな", price: 1050 },
  ],
  omuspa: [
    { id: "napolitan", name: "オムスパナポリタン", price: 1150 },
    { id: "mentaiko-spa", name: "オムスパ明太子", price: 1150 },
  ],
  drink: [
    { id: "coffee", name: "コーヒー", price: 400 },
    { id: "ice-coffee", name: "アイスコーヒー", price: 400, note: "夏季限定" },
    { id: "tea", name: "紅茶", price: 400, note: "ホット/アイス" },
    { id: "grapefruit", name: "グレープフルーツジュース", price: 400 },
    { id: "orange", name: "オレンジジュース", price: 400 },
    { id: "apple", name: "りんごジュース", price: 400 },
    { id: "cola", name: "コーラ", price: 300 },
    { id: "oolong", name: "ウーロン茶", price: 300 },
  ],
  beer: [
    { id: "heineken", name: "ハイネケン", price: 500 },
    { id: "guinness", name: "ギネスビール", price: 570 },
  ],
  nonalcohol: [
    { id: "kirin-free", name: "キリン グリーンズフリー", price: 420 },
  ],
};

const SAUCES = [
  { id: "demi", name: "デミグラスソース" },
  { id: "curry", name: "カレーソース" },
  { id: "white", name: "ホワイトソース" },
];

const TOPPINGS = [
  { id: "mushroom", name: "マッシュルーム", price: 150 },
  { id: "butter", name: "バター", price: 150 },
  { id: "cheese", name: "チーズ", price: 150 },
  { id: "wiener", name: "ウインナー", price: 200 },
  { id: "seafood", name: "シーフード", price: 250 },
];

// オムライスのサイズ（オムスパは1.5倍固定なので除外）
const OMURICE_SIZES = [
  { id: "normal", name: "通常", extra: 0 },
  { id: "1.5x", name: "1.5倍", extra: 150 },
  { id: "2x", name: "2倍", extra: 300 },
  { id: "3x", name: "3倍", extra: 600 },
];

const NUM_TABLES = 10;

const CATEGORY_TABS = [
  { id: "omurice", label: "オムライス", icon: UtensilsCrossed },
  { id: "omuspa", label: "オムスパ", icon: UtensilsCrossed },
  { id: "drink", label: "ドリンク", icon: Coffee },
  { id: "beer", label: "ビール", icon: Beer },
  { id: "nonalcohol", label: "ノンアル", icon: Wine },
];

const DEMO_KEYS = [
  { id: "adultM", label: "大人 男" },
  { id: "adultF", label: "大人 女" },
  { id: "childM", label: "子供 男" },
  { id: "childF", label: "子供 女" },
];

/* =========================================================
 *  ヘルパー
 * ========================================================= */
const yen = (n) => "¥" + n.toLocaleString();

const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const emptyDemographics = () => ({ adultM: 0, adultF: 0, childM: 0, childF: 0 });

const sumDemographics = (d) =>
  (d?.adultM || 0) + (d?.adultF || 0) + (d?.childM || 0) + (d?.childF || 0);

const calcUnitPrice = (line) => {
  let unit = line.basePrice;
  if (line.size) {
    const s = OMURICE_SIZES.find((x) => x.id === line.size);
    unit += s?.extra || 0;
  }
  if (line.toppings) {
    line.toppings.forEach((t) => {
      const tp = TOPPINGS.find((x) => x.id === t.id);
      unit += (tp?.price || 0) * t.qty;
    });
  }
  return unit;
};

const calcLineTotal = (line) => calcUnitPrice(line) * line.quantity;

const calcTableTotal = (order) =>
  (order?.items || []).reduce((sum, l) => sum + calcLineTotal(l), 0);

const formatTime = (ts) => {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
};

const formatDate = (ts = Date.now()) => {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const w = ["日", "月", "火", "水", "木", "金", "土"][d.getDay()];
  return `${y}/${m}/${day}(${w})`;
};

/* =========================================================
 *  メイン
 * ========================================================= */
export default function RestaurantOrderApp() {
  const [view, setView] = useState("home"); // home | table | menu | history
  const [activeTableId, setActiveTableId] = useState(null);
  const [menuCategory, setMenuCategory] = useState("omurice");
  const [customizing, setCustomizing] = useState(null); // {category, item}
  const [tableOrders, setTableOrders] = useState({}); // {1: {items, demographics}}
  const [history, setHistory] = useState([]);
  const [confirmCloseId, setConfirmCloseId] = useState(null);

  /* ---- テーブル操作 ---- */
  const ensureTable = (id) => {
    setTableOrders((prev) =>
      prev[id]
        ? prev
        : { ...prev, [id]: { items: [], demographics: emptyDemographics() } }
    );
  };

  const updateDemographic = (tableId, key, delta) => {
    setTableOrders((prev) => {
      const cur = prev[tableId] || {
        items: [],
        demographics: emptyDemographics(),
      };
      const next = Math.max(0, (cur.demographics[key] || 0) + delta);
      return {
        ...prev,
        [tableId]: {
          ...cur,
          demographics: { ...cur.demographics, [key]: next },
        },
      };
    });
  };

  const addLineToTable = (tableId, line) => {
    setTableOrders((prev) => {
      const cur = prev[tableId] || {
        items: [],
        demographics: emptyDemographics(),
      };
      return { ...prev, [tableId]: { ...cur, items: [...cur.items, line] } };
    });
  };

  const updateLineQty = (tableId, lineId, delta) => {
    setTableOrders((prev) => {
      const cur = prev[tableId];
      if (!cur) return prev;
      const items = cur.items
        .map((l) =>
          l.id === lineId ? { ...l, quantity: l.quantity + delta } : l
        )
        .filter((l) => l.quantity > 0);
      return { ...prev, [tableId]: { ...cur, items } };
    });
  };

  const removeLine = (tableId, lineId) => {
    setTableOrders((prev) => {
      const cur = prev[tableId];
      if (!cur) return prev;
      return {
        ...prev,
        [tableId]: { ...cur, items: cur.items.filter((l) => l.id !== lineId) },
      };
    });
  };

  const closeTable = (tableId) => {
    const order = tableOrders[tableId];
    if (!order || order.items.length === 0) return;
    const total = calcTableTotal(order);
    const record = {
      id: newId(),
      tableId,
      items: order.items,
      demographics: order.demographics,
      closedAt: Date.now(),
      total,
    };
    setHistory((prev) => [record, ...prev]);
    setTableOrders((prev) => {
      const cp = { ...prev };
      delete cp[tableId];
      return cp;
    });
    setConfirmCloseId(null);
    setView("home");
    setActiveTableId(null);
  };

  /* ---- 派生値 ---- */
  const todayHistory = history; // プロトタイプではセッション全件 = 当日扱い
  const todaySummary = useMemo(() => {
    const totalSales = todayHistory.reduce((s, o) => s + o.total, 0);
    const orderCount = todayHistory.length;
    const demo = todayHistory.reduce(
      (acc, o) => {
        DEMO_KEYS.forEach(({ id }) => {
          acc[id] += o.demographics?.[id] || 0;
        });
        return acc;
      },
      { adultM: 0, adultF: 0, childM: 0, childF: 0 }
    );
    return { totalSales, orderCount, demo };
  }, [todayHistory]);

  /* =========================================================
   *  画面切り替え
   * ========================================================= */
  return (
    <div className="min-h-screen bg-stone-50 text-stone-800 max-w-md mx-auto relative pb-20">
      {/* ヘッダー */}
      <header className="sticky top-0 z-10 bg-orange-500 text-white px-4 py-3 shadow">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5" />
            <h1 className="font-bold text-lg">注文管理</h1>
          </div>
          <div className="text-xs opacity-90">{formatDate()}</div>
        </div>
      </header>

      {/* メイン */}
      {view === "home" && (
        <HomeView
          tableOrders={tableOrders}
          onSelectTable={(id) => {
            ensureTable(id);
            setActiveTableId(id);
            setView("table");
          }}
        />
      )}

      {view === "table" && activeTableId != null && (
        <TableView
          tableId={activeTableId}
          order={
            tableOrders[activeTableId] || {
              items: [],
              demographics: emptyDemographics(),
            }
          }
          onBack={() => {
            setActiveTableId(null);
            setView("home");
          }}
          onUpdateDemo={(key, delta) =>
            updateDemographic(activeTableId, key, delta)
          }
          onUpdateQty={(lineId, delta) =>
            updateLineQty(activeTableId, lineId, delta)
          }
          onRemove={(lineId) => removeLine(activeTableId, lineId)}
          onAddMenu={() => setView("menu")}
          onClose={() => setConfirmCloseId(activeTableId)}
        />
      )}

      {view === "menu" && (
        <MenuView
          category={menuCategory}
          onChangeCategory={setMenuCategory}
          onClose={() => setView("table")}
          onPickItem={(category, item) => {
            // ドリンク類は即追加、オムライス類はカスタマイズ
            if (category === "omurice" || category === "omuspa") {
              setCustomizing({ category, item });
            } else {
              addLineToTable(activeTableId, {
                id: newId(),
                category,
                itemId: item.id,
                name: item.name,
                basePrice: item.price,
                quantity: 1,
              });
              setView("table");
            }
          }}
        />
      )}

      {view === "history" && (
        <HistoryView history={todayHistory} summary={todaySummary} />
      )}

      {/* カスタマイズシート */}
      {customizing && (
        <CustomizeSheet
          category={customizing.category}
          item={customizing.item}
          onCancel={() => setCustomizing(null)}
          onConfirm={(line) => {
            addLineToTable(activeTableId, line);
            setCustomizing(null);
            setView("table");
          }}
        />
      )}

      {/* 会計確認 */}
      {confirmCloseId != null && (
        <ConfirmDialog
          title={`テーブル ${confirmCloseId} を会計しますか？`}
          message={`合計 ${yen(
            calcTableTotal(tableOrders[confirmCloseId])
          )} を本日の履歴に登録します。`}
          confirmLabel="会計する"
          onConfirm={() => closeTable(confirmCloseId)}
          onCancel={() => setConfirmCloseId(null)}
        />
      )}

      {/* ボトムナビ（home/historyの時だけ表示） */}
      {(view === "home" || view === "history") && (
        <nav className="fixed bottom-0 inset-x-0 max-w-md mx-auto bg-white border-t border-stone-200 flex">
          <NavBtn
            active={view === "home"}
            icon={ShoppingCart}
            label="テーブル"
            onClick={() => setView("home")}
          />
          <NavBtn
            active={view === "history"}
            icon={History}
            label="履歴"
            onClick={() => setView("history")}
          />
        </nav>
      )}
    </div>
  );
}

/* =========================================================
 *  ホーム（テーブル一覧）
 * ========================================================= */
function HomeView({ tableOrders, onSelectTable }) {
  const occupiedCount = Object.values(tableOrders).filter(
    (o) => o.items.length > 0 || sumDemographics(o.demographics) > 0
  ).length;
  const subtotal = Object.values(tableOrders).reduce(
    (s, o) => s + calcTableTotal(o),
    0
  );

  return (
    <div className="px-4 pt-4">
      <div className="grid grid-cols-2 gap-3 mb-4">
        <StatCard label="使用中テーブル" value={`${occupiedCount} / ${NUM_TABLES}`} />
        <StatCard label="現在の未会計" value={yen(subtotal)} />
      </div>

      <h2 className="text-sm font-semibold text-stone-600 mb-2 px-1">
        テーブル選択
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: NUM_TABLES }, (_, i) => i + 1).map((id) => {
          const order = tableOrders[id];
          const itemCount =
            order?.items.reduce((s, l) => s + l.quantity, 0) || 0;
          const total = order ? calcTableTotal(order) : 0;
          const occupied = order && (itemCount > 0 || sumDemographics(order.demographics) > 0);
          return (
            <button
              key={id}
              onClick={() => onSelectTable(id)}
              className={
                "rounded-xl p-4 text-left shadow-sm border transition active:scale-95 " +
                (occupied
                  ? "bg-orange-50 border-orange-300"
                  : "bg-white border-stone-200")
              }
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  <span className="text-stone-400 text-sm font-normal mr-1">
                    No.
                  </span>
                  {id}
                </span>
                {occupied ? (
                  <span className="text-xs bg-orange-500 text-white px-2 py-0.5 rounded-full">
                    使用中
                  </span>
                ) : (
                  <span className="text-xs text-stone-400">空席</span>
                )}
              </div>
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-stone-500">{itemCount} 品</span>
                <span className="font-semibold text-stone-800">
                  {yen(total)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="bg-white rounded-xl p-3 border border-stone-200 shadow-sm">
      <div className="text-xs text-stone-500">{label}</div>
      <div className="text-xl font-bold mt-1">{value}</div>
    </div>
  );
}

function NavBtn({ active, icon: Icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className={
        "flex-1 py-3 flex flex-col items-center gap-0.5 text-xs " +
        (active ? "text-orange-600" : "text-stone-500")
      }
    >
      <Icon className="w-5 h-5" />
      {label}
    </button>
  );
}

/* =========================================================
 *  テーブル詳細
 * ========================================================= */
function TableView({
  tableId,
  order,
  onBack,
  onUpdateDemo,
  onUpdateQty,
  onRemove,
  onAddMenu,
  onClose,
}) {
  const total = calcTableTotal(order);
  const peopleTotal = sumDemographics(order.demographics);
  const itemCount = order.items.reduce((s, l) => s + l.quantity, 0);

  return (
    <div className="pb-32">
      <div className="px-4 pt-3 pb-2 flex items-center gap-2">
        <button
          onClick={onBack}
          className="p-2 -ml-2 active:bg-stone-200 rounded-full"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-bold">テーブル {tableId}</h2>
        <span className="ml-auto text-sm text-stone-500">
          {itemCount}品 / {peopleTotal}名
        </span>
      </div>

      {/* 客層 */}
      <section className="px-4 mt-2">
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-stone-500" />
            <h3 className="font-semibold text-sm">客層 / 人数</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {DEMO_KEYS.map(({ id, label }) => (
              <DemoCounter
                key={id}
                label={label}
                value={order.demographics[id] || 0}
                onMinus={() => onUpdateDemo(id, -1)}
                onPlus={() => onUpdateDemo(id, +1)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 注文一覧 */}
      <section className="px-4 mt-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-sm">注文内容</h3>
          <span className="text-xs text-stone-500">{order.items.length} 行</span>
        </div>
        {order.items.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-stone-300 p-8 text-center text-stone-400 text-sm">
            まだ注文はありません
          </div>
        ) : (
          <div className="space-y-2">
            {order.items.map((line) => (
              <OrderLine
                key={line.id}
                line={line}
                onPlus={() => onUpdateQty(line.id, +1)}
                onMinus={() => onUpdateQty(line.id, -1)}
                onRemove={() => onRemove(line.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* 合計 */}
      <section className="px-4 mt-4">
        <div className="bg-white rounded-xl border border-stone-200 p-4 flex items-center justify-between">
          <span className="text-stone-600">合計</span>
          <span className="text-2xl font-bold">{yen(total)}</span>
        </div>
      </section>

      {/* 下部固定アクション */}
      <div className="fixed bottom-0 inset-x-0 max-w-md mx-auto bg-white border-t border-stone-200 p-3 grid grid-cols-2 gap-2">
        <button
          onClick={onAddMenu}
          className="bg-orange-500 text-white rounded-xl py-3 font-semibold flex items-center justify-center gap-1 active:bg-orange-600"
        >
          <Plus className="w-4 h-4" />
          メニュー追加
        </button>
        <button
          onClick={onClose}
          disabled={order.items.length === 0}
          className={
            "rounded-xl py-3 font-semibold flex items-center justify-center gap-1 " +
            (order.items.length === 0
              ? "bg-stone-200 text-stone-400"
              : "bg-stone-800 text-white active:bg-stone-900")
          }
        >
          <Receipt className="w-4 h-4" />
          会計
        </button>
      </div>
    </div>
  );
}

function DemoCounter({ label, value, onMinus, onPlus }) {
  return (
    <div className="flex items-center justify-between bg-stone-50 border border-stone-200 rounded-lg px-2 py-1">
      <span className="text-sm">{label}</span>
      <div className="flex items-center gap-2">
        <IconBtn onClick={onMinus} disabled={value === 0}>
          <Minus className="w-3 h-3" />
        </IconBtn>
        <span className="w-5 text-center font-semibold">{value}</span>
        <IconBtn onClick={onPlus}>
          <Plus className="w-3 h-3" />
        </IconBtn>
      </div>
    </div>
  );
}

function IconBtn({ children, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={
        "w-7 h-7 rounded-full flex items-center justify-center border " +
        (disabled
          ? "border-stone-200 text-stone-300"
          : "border-stone-300 text-stone-700 active:bg-stone-200")
      }
    >
      {children}
    </button>
  );
}

function OrderLine({ line, onPlus, onMinus, onRemove }) {
  const unit = calcUnitPrice(line);
  const totalLine = unit * line.quantity;
  const sauceName = line.sauce
    ? SAUCES.find((s) => s.id === line.sauce)?.name
    : null;
  const sizeName =
    line.size && line.size !== "normal"
      ? OMURICE_SIZES.find((s) => s.id === line.size)?.name
      : null;
  const toppingsLabel =
    line.toppings && line.toppings.length > 0
      ? line.toppings
          .map((t) => {
            const tp = TOPPINGS.find((x) => x.id === t.id);
            return tp ? `${tp.name}${t.qty > 1 ? `×${t.qty}` : ""}` : null;
          })
          .filter(Boolean)
          .join(", ")
      : null;

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="font-semibold">{line.name}</div>
          {(sizeName || sauceName || toppingsLabel) && (
            <div className="text-xs text-stone-500 mt-0.5 leading-relaxed">
              {[sizeName, sauceName, toppingsLabel].filter(Boolean).join(" / ")}
            </div>
          )}
          <div className="text-xs text-stone-400 mt-1">単価 {yen(unit)}</div>
        </div>
        <button
          onClick={onRemove}
          className="text-stone-400 active:text-red-500 p-1"
          aria-label="削除"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-2">
          <IconBtn onClick={onMinus}>
            <Minus className="w-3 h-3" />
          </IconBtn>
          <span className="w-6 text-center font-semibold">
            {line.quantity}
          </span>
          <IconBtn onClick={onPlus}>
            <Plus className="w-3 h-3" />
          </IconBtn>
        </div>
        <div className="font-bold">{yen(totalLine)}</div>
      </div>
    </div>
  );
}

/* =========================================================
 *  メニュー画面
 * ========================================================= */
function MenuView({ category, onChangeCategory, onClose, onPickItem }) {
  const items = MENU[category] || [];
  return (
    <div className="fixed inset-0 max-w-md mx-auto bg-stone-50 z-20 flex flex-col">
      <div className="bg-white border-b border-stone-200 px-3 py-3 flex items-center gap-2">
        <button
          onClick={onClose}
          className="p-2 -ml-1 active:bg-stone-100 rounded-full"
        >
          <X className="w-5 h-5" />
        </button>
        <h2 className="font-bold text-lg">メニューを選ぶ</h2>
      </div>

      {/* カテゴリタブ */}
      <div className="bg-white border-b border-stone-200 px-2 overflow-x-auto">
        <div className="flex gap-1 py-2 min-w-max">
          {CATEGORY_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onChangeCategory(id)}
              className={
                "px-3 py-1.5 rounded-full text-sm flex items-center gap-1 " +
                (category === id
                  ? "bg-orange-500 text-white"
                  : "bg-stone-100 text-stone-600")
              }
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 一覧 */}
      <div className="flex-1 overflow-y-auto p-3">
        <div className="grid grid-cols-1 gap-2">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => onPickItem(category, item)}
              className="bg-white rounded-xl border border-stone-200 p-4 flex items-center justify-between text-left active:bg-stone-50"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{item.name}</span>
                  {item.badge && (
                    <span className="text-xs bg-red-500 text-white px-1.5 py-0.5 rounded">
                      {item.badge}
                    </span>
                  )}
                </div>
                {item.note && (
                  <div className="text-xs text-stone-500 mt-1">{item.note}</div>
                )}
                {(category === "omurice" || category === "omuspa") && (
                  <div className="text-xs text-stone-400 mt-1">
                    タップしてカスタマイズ
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="font-bold">{yen(item.price)}</div>
                <ChevronRight className="w-4 h-4 text-stone-400 ml-auto mt-1" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
 *  カスタマイズ
 * ========================================================= */
function CustomizeSheet({ category, item, onCancel, onConfirm }) {
  const isOmurice = category === "omurice";
  const [size, setSize] = useState(isOmurice ? "normal" : "1.5x");
  const [sauce, setSauce] = useState("demi");
  const [toppings, setToppings] = useState({}); // { id: qty }
  const [quantity, setQuantity] = useState(1);

  const provisionalLine = {
    basePrice: item.price,
    size: isOmurice ? size : null,
    sauce,
    toppings: Object.entries(toppings)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => ({ id, qty })),
    quantity,
  };
  const unit = calcUnitPrice(provisionalLine);
  const total = unit * quantity;

  const handleAdd = () => {
    onConfirm({
      id: newId(),
      category,
      itemId: item.id,
      name: item.name,
      basePrice: item.price,
      size: isOmurice ? size : "1.5x",
      sauce,
      toppings: provisionalLine.toppings,
      quantity,
    });
  };

  return (
    <div
      className="fixed inset-0 z-30 max-w-md mx-auto flex items-end"
      style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
    >
      <div className="w-full bg-white rounded-t-2xl max-h-screen flex flex-col">
        <div className="px-4 py-3 border-b border-stone-200 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg">{item.name}</h3>
            <div className="text-xs text-stone-500">
              基本 {yen(item.price)}
              {!isOmurice && " / 1.5倍ワンサイズ"}
            </div>
          </div>
          <button
            onClick={onCancel}
            className="p-2 active:bg-stone-100 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-5">
          {isOmurice && (
            <Section title="サイズ">
              <div className="grid grid-cols-4 gap-2">
                {OMURICE_SIZES.map((s) => (
                  <Choice
                    key={s.id}
                    selected={size === s.id}
                    onClick={() => setSize(s.id)}
                  >
                    <div>{s.name}</div>
                    <div className="text-xs opacity-80">
                      {s.extra > 0 ? `+¥${s.extra}` : "—"}
                    </div>
                  </Choice>
                ))}
              </div>
            </Section>
          )}

          <Section title="ソース（自家製・3種から）">
            <div className="grid grid-cols-3 gap-2">
              {SAUCES.map((s) => (
                <Choice
                  key={s.id}
                  selected={sauce === s.id}
                  onClick={() => setSauce(s.id)}
                >
                  {s.name}
                </Choice>
              ))}
            </div>
          </Section>

          <Section title="トッピング（任意）">
            <div className="space-y-2">
              {TOPPINGS.map((t) => {
                const qty = toppings[t.id] || 0;
                return (
                  <div
                    key={t.id}
                    className="flex items-center justify-between bg-stone-50 border border-stone-200 rounded-lg px-3 py-2"
                  >
                    <div>
                      <div className="text-sm font-medium">{t.name}</div>
                      <div className="text-xs text-stone-500">
                        +{yen(t.price)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <IconBtn
                        onClick={() =>
                          setToppings((p) => ({
                            ...p,
                            [t.id]: Math.max(0, (p[t.id] || 0) - 1),
                          }))
                        }
                        disabled={qty === 0}
                      >
                        <Minus className="w-3 h-3" />
                      </IconBtn>
                      <span className="w-5 text-center font-semibold">
                        {qty}
                      </span>
                      <IconBtn
                        onClick={() =>
                          setToppings((p) => ({
                            ...p,
                            [t.id]: (p[t.id] || 0) + 1,
                          }))
                        }
                      >
                        <Plus className="w-3 h-3" />
                      </IconBtn>
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>

          <Section title="数量">
            <div className="flex items-center gap-3">
              <IconBtn
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity === 1}
              >
                <Minus className="w-3 h-3" />
              </IconBtn>
              <span className="w-8 text-center font-bold text-lg">
                {quantity}
              </span>
              <IconBtn onClick={() => setQuantity((q) => q + 1)}>
                <Plus className="w-3 h-3" />
              </IconBtn>
              <span className="ml-auto text-sm text-stone-500">
                単価 {yen(unit)}
              </span>
            </div>
          </Section>
        </div>

        <div className="border-t border-stone-200 p-3 flex items-center gap-3">
          <div>
            <div className="text-xs text-stone-500">合計</div>
            <div className="text-xl font-bold">{yen(total)}</div>
          </div>
          <button
            onClick={handleAdd}
            className="ml-auto bg-orange-500 text-white px-5 py-3 rounded-xl font-semibold active:bg-orange-600 flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            注文に追加
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div>
      <h4 className="text-sm font-semibold text-stone-700 mb-2">{title}</h4>
      {children}
    </div>
  );
}

function Choice({ selected, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={
        "rounded-lg py-2 text-xs font-medium border " +
        (selected
          ? "bg-orange-500 text-white border-orange-500"
          : "bg-white text-stone-700 border-stone-200")
      }
    >
      {children}
    </button>
  );
}

/* =========================================================
 *  履歴
 * ========================================================= */
function HistoryView({ history, summary }) {
  const [openId, setOpenId] = useState(null);
  return (
    <div className="px-4 pt-4">
      <h2 className="text-sm font-semibold text-stone-600 mb-2 px-1">
        本日のサマリー
      </h2>
      <div className="bg-white rounded-xl border border-stone-200 p-4 mb-4">
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <div className="text-xs text-stone-500">売上合計</div>
            <div className="text-2xl font-bold">{yen(summary.totalSales)}</div>
          </div>
          <div>
            <div className="text-xs text-stone-500">会計件数</div>
            <div className="text-2xl font-bold">{summary.orderCount}</div>
          </div>
        </div>
        <div className="border-t border-stone-100 pt-3">
          <div className="text-xs text-stone-500 mb-1">客層 集計</div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {DEMO_KEYS.map(({ id, label }) => (
              <div key={id} className="bg-stone-50 rounded-lg py-2">
                <div className="text-xs text-stone-500">{label}</div>
                <div className="font-bold">{summary.demo[id]}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <h2 className="text-sm font-semibold text-stone-600 mb-2 px-1">
        注文履歴（新しい順）
      </h2>
      {history.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-stone-300 p-8 text-center text-stone-400 text-sm">
          本日の会計履歴はまだありません
        </div>
      ) : (
        <div className="space-y-2">
          {history.map((rec) => {
            const isOpen = openId === rec.id;
            const itemCount = rec.items.reduce((s, l) => s + l.quantity, 0);
            const peopleTotal = sumDemographics(rec.demographics);
            return (
              <div
                key={rec.id}
                className="bg-white rounded-xl border border-stone-200 overflow-hidden"
              >
                <button
                  onClick={() => setOpenId(isOpen ? null : rec.id)}
                  className="w-full p-3 flex items-center justify-between text-left active:bg-stone-50"
                >
                  <div>
                    <div className="font-semibold">
                      テーブル {rec.tableId}
                      <span className="ml-2 text-xs text-stone-400 font-normal">
                        {formatTime(rec.closedAt)}
                      </span>
                    </div>
                    <div className="text-xs text-stone-500 mt-0.5">
                      {itemCount}品 / {peopleTotal}名
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">{yen(rec.total)}</div>
                    <CheckCircle2 className="w-4 h-4 text-green-500 ml-auto mt-1" />
                  </div>
                </button>
                {isOpen && (
                  <div className="border-t border-stone-100 bg-stone-50 px-3 py-3 space-y-2 text-sm">
                    {rec.items.map((line) => (
                      <div
                        key={line.id}
                        className="flex items-start justify-between gap-2"
                      >
                        <div className="flex-1">
                          <div className="font-medium">
                            {line.name}{" "}
                            <span className="text-stone-400 text-xs">
                              ×{line.quantity}
                            </span>
                          </div>
                          <div className="text-xs text-stone-500">
                            {[
                              line.size && line.size !== "normal"
                                ? OMURICE_SIZES.find((s) => s.id === line.size)
                                    ?.name
                                : null,
                              line.sauce
                                ? SAUCES.find((s) => s.id === line.sauce)?.name
                                : null,
                              line.toppings && line.toppings.length > 0
                                ? line.toppings
                                    .map((t) => {
                                      const tp = TOPPINGS.find(
                                        (x) => x.id === t.id
                                      );
                                      return tp
                                        ? `${tp.name}${
                                            t.qty > 1 ? `×${t.qty}` : ""
                                          }`
                                        : null;
                                    })
                                    .filter(Boolean)
                                    .join(", ")
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" / ")}
                          </div>
                        </div>
                        <div className="font-semibold">
                          {yen(calcLineTotal(line))}
                        </div>
                      </div>
                    ))}
                    <div className="border-t border-stone-200 pt-2 flex justify-between font-bold">
                      <span>合計</span>
                      <span>{yen(rec.total)}</span>
                    </div>
                    <div className="text-xs text-stone-500">
                      客層:{" "}
                      {DEMO_KEYS.map(
                        ({ id, label }) =>
                          `${label} ${rec.demographics?.[id] || 0}`
                      ).join(" / ")}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
 *  確認ダイアログ
 * ========================================================= */
function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }) {
  return (
    <div
      className="fixed inset-0 z-40 max-w-md mx-auto flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
    >
      <div className="bg-white rounded-2xl w-full p-5">
        <h3 className="font-bold text-lg mb-2">{title}</h3>
        <p className="text-sm text-stone-600 mb-4">{message}</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onCancel}
            className="rounded-xl py-3 bg-stone-100 text-stone-700 font-semibold active:bg-stone-200"
          >
            キャンセル
          </button>
          <button
            onClick={onConfirm}
            className="rounded-xl py-3 bg-orange-500 text-white font-semibold active:bg-orange-600"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
