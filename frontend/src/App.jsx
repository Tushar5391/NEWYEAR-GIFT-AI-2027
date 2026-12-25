import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Gift, Sparkles, Heart, ArrowRight, WandSparkles,
  Stars, PartyPopper, Trash2, Search, X, Clock,
  ShoppingBag, MessageCircle, CheckCircle2, RefreshCw,
  Crown, Filter, Copy, CalendarDays
} from "lucide-react";
import "./App.css";

const API_URL = "https://newyear-gift-ai-2027.onrender.com/api/recommend";

const getGiftImage = (giftName) => {
  const filename = giftName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

  return `/images/${filename}.svg`;
};

function GiftImage({ giftName }) {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="gift-image-wrapper">
      {!imageError ? (
        <img
          className="gift-product-image"
          src={getGiftImage(giftName)}
          alt={giftName}
          loading="lazy"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className="gift-image-fallback">
          <Gift size={48} />
          <span>{giftName}</span>
        </div>
      )}
    </div>
  );
}

function App() {
  const [form, setForm] = useState({
    relationship: "girlfriend",
    age_group: "young",
    interest: "fashion",
    budget: 2000,
  });

  const [gifts, setGifts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);
  const [toast, setToast] = useState("");
  const [copied, setCopied] = useState(false);

  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("giftWishlist")) || [];
    } catch {
      return [];
    }
  });

  // LIVE COUNTDOWN

  const getCountdown = () => {
    const target = new Date("2027-01-01T00:00:00+05:30").getTime();
    const difference = Math.max(0, target - Date.now());

    return {
      days: Math.floor(difference / 86400000),
      hours: Math.floor((difference % 86400000) / 3600000),
      minutes: Math.floor((difference % 3600000) / 60000),
      seconds: Math.floor((difference % 60000) / 1000),
    };
  };

  const [countdown, setCountdown] = useState(getCountdown);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(getCountdown());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // TOAST NOTIFICATION

  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2500);
  };

  // SAVE WISHLIST

  const saveWishlist = (updated) => {
    setWishlist(updated);
    localStorage.setItem("giftWishlist", JSON.stringify(updated));
  };

  const isSaved = (gift) =>
    wishlist.some(
      (item) =>
        item.gift_name === gift.gift_name &&
        item.price === gift.price &&
        item.category === gift.category
    );

  const toggleWishlist = (gift) => {
    if (isSaved(gift)) {
      saveWishlist(
        wishlist.filter(
          (item) =>
            !(
              item.gift_name === gift.gift_name &&
              item.price === gift.price &&
              item.category === gift.category
            )
        )
      );
      notify("Removed from wishlist");
    } else {
      saveWishlist([...wishlist, gift]);
      notify("Added to your wishlist ❤️");
    }
  };

  // PERSONALIZED MESSAGE

  const getPersonalizedMessage = (gift) => {
    const person = form.relationship.replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );

    return `This New Year 2027, surprise your ${person} with ${gift.gift_name}. A thoughtful gift that shows how much you care. Here's to beautiful memories and wonderful moments ahead! ✨🎁`;
  };

  const copyMessage = async (gift) => {
    try {
      await navigator.clipboard.writeText(getPersonalizedMessage(gift));
      setCopied(true);
      notify("Personalized message copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify("Unable to copy message");
    }
  };

  // FORM HANDLING

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // AI BACKEND CONNECTION

  const findGifts = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setGifts([]);
    setSearch("");
    setActiveCategory("All");
    setShowWishlistOnly(false);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          budget: Number(form.budget),
        }),
      });

      let data;

      try {
        data = await response.json();
      } catch {
        throw new Error("Backend returned an invalid response.");
      }

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail || data)
        );
      }

      if (!Array.isArray(data.recommendations)) {
        throw new Error("Invalid API response.");
      }

      if (data.recommendations.length === 0) {
        setError("No gifts found. Try increasing your budget.");
      } else {
        setGifts(data.recommendations);
        notify(`${data.recommendations.length} gifts discovered! 🎁`);

        setTimeout(() => {
          document.getElementById("results")?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 200);
      }
    } catch (err) {
      console.error("GIFT API ERROR:", err);

      setError(
        err instanceof TypeError
          ? "Cannot connect to backend. Check that Python server is running."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  // CATEGORIES

  const categories = useMemo(() => {
    return [
      "All",
      ...new Set(gifts.map((gift) => gift.category).filter(Boolean)),
    ];
  }, [gifts]);

  // FILTERING AND SEARCH

  const filteredGifts = useMemo(() => {
    return gifts.filter((gift) => {
      const matchesSearch = gift.gift_name
        ?.toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        activeCategory === "All" ||
        gift.category === activeCategory;

      const matchesWishlist =
        !showWishlistOnly || isSaved(gift);

      return matchesSearch && matchesCategory && matchesWishlist;
    });
  }, [gifts, search, activeCategory, showWishlistOnly, wishlist]);

  // GIFT CARD

  const GiftCard = ({ gift, index }) => (
    <motion.article
      className="gift-result"
      layout
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      whileHover={{ y: -7 }}
    >
      <button
        className={`wishlist-button ${isSaved(gift) ? "saved" : ""}`}
        onClick={() => toggleWishlist(gift)}
        type="button"
        aria-label="Toggle wishlist"
      >
        <Heart
          size={20}
          fill={isSaved(gift) ? "currentColor" : "none"}
        />
      </button>

      <GiftImage giftName={gift.gift_name} />

      <div className="gift-card-content">
        <span className="gift-category">
          {gift.category}
        </span>

        <h3>{gift.gift_name}</h3>

        <p className="gift-price">
          ₹{Number(gift.price).toLocaleString("en-IN")}
        </p>

        {typeof gift.score === "number" && (
          <div className="match-score">
            <span>AI MATCH</span>
            <strong>{gift.score.toFixed(1)}%</strong>
          </div>
        )}

        <div className="personal-message">
          <p>{getPersonalizedMessage(gift)}</p>

          <button
            type="button"
            onClick={() => copyMessage(gift)}
          >
            <Copy size={14} />
            Copy message
          </button>
        </div>
      </div>
    </motion.article>
  );

  return (
    <div className="app">

      {/* TOAST */}

      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast"
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <CheckCircle2 size={19} />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* NAVBAR */}

      <nav className="navbar">
        <a href="#home" className="brand">
          <div className="brand-icon">
            <Gift size={22} />
          </div>

          <span>
            NEWYEAR <span className="gold">GIFT AI</span>
          </span>
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#recommend">Find Gifts</a>
          <a href="#results">Gallery</a>
          <a href="#wishlist">Wishlist ({wishlist.length})</a>
          <a href="#about">About</a>
        </div>

        <div className="year-badge">
          <Sparkles size={15} />
          2027 EDITION
        </div>
      </nav>

      <main>

        {/* HERO */}

        <section className="hero" id="home">
          <motion.div
            className="hero-content"
            initial={{ opacity: 0, x: -35 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="eyebrow">
              <Stars size={16} />
              THE ART OF GIFTING
            </div>

            <h1>
              Make Every
              <br />
              Moment <span>Magical.</span>
            </h1>

            <p>
              Every relationship deserves something special.
              Let AI help you discover the perfect gift for
              the people who matter most.
            </p>

            <a href="#recommend" className="hero-button">
              Discover Your Gift
              <ArrowRight size={18} />
            </a>

            <div className="hero-note">
              <Heart size={15} />
              Made for moments that matter.
            </div>
          </motion.div>

          <motion.div
            className="hero-visual"
            animate={{ y: [0, -14, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
          >
            <div className="glow"></div>

            <div className="gift-box">
              <Gift size={115} strokeWidth={1} />

              <Sparkles className="spark spark-one" />
              <Sparkles className="spark spark-two" />
            </div>

            <div className="visual-caption">
              ✦ A LITTLE MAGIC, A LOT OF LOVE
            </div>
          </motion.div>
        </section>

        {/* COUNTDOWN */}

        <section className="countdown-section">
          <div className="countdown-heading">
            <div className="eyebrow">
              <PartyPopper size={16} />
              THE CELEBRATION BEGINS
            </div>

            <h2>Countdown to <span>2027</span></h2>
            <p>A new year. New dreams. Endless possibilities.</p>
          </div>

          <div className="countdown-grid">
            {[
              ["Days", countdown.days],
              ["Hours", countdown.hours],
              ["Minutes", countdown.minutes],
              ["Seconds", countdown.seconds],
            ].map(([label, value]) => (
              <motion.div
                className="countdown-box"
                key={label}
                animate={{ scale: [1, 1.025, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
              >
                <strong>{String(value).padStart(2, "0")}</strong>
                <span>{label}</span>
              </motion.div>
            ))}
          </div>
        </section>

        {/* FEATURES */}

        <section className="features">
          <div className="feature-card">
            <Sparkles />
            <h3>AI Powered</h3>
            <p>Intelligent gift recommendations</p>
          </div>

          <div className="feature-card">
            <Heart />
            <h3>Made Personal</h3>
            <p>Gifts for every special relationship</p>
          </div>

          <div className="feature-card">
            <Crown />
            <h3>Budget Friendly</h3>
            <p>Discover gifts within your budget</p>
          </div>
        </section>

        {/* RECOMMENDATION FORM */}

        <section className="recommend-section" id="recommend">
          <div className="section-heading">
            <div className="eyebrow">
              <WandSparkles size={16} />
              YOUR PERSONAL GIFT FINDER
            </div>

            <h2>
              Find the <span>Perfect Gift.</span>
            </h2>

            <p>
              Tell us a little about your special person.
            </p>
          </div>

          <div className="recommend-card">
            <form onSubmit={findGifts}>
              <div className="form-grid">

                <div className="input-group">
                  <label>WHO IS THE GIFT FOR?</label>

                  <select
                    name="relationship"
                    value={form.relationship}
                    onChange={handleChange}
                  >
                    <option value="girlfriend">Girlfriend</option>
                    <option value="boyfriend">Boyfriend</option>
                    <option value="father">Father</option>
                    <option value="mother">Mother</option>
                    <option value="brother">Brother</option>
                    <option value="best friend">Best Friend</option>
                    <option value="teacher">Teacher</option>
                    <option value="colleague">Colleague</option>
                  </select>
                </div>

                <div className="input-group">
                  <label>AGE GROUP</label>

                  <select
                    name="age_group"
                    value={form.age_group}
                    onChange={handleChange}
                  >
                    <option value="young">Young</option>
                    <option value="adult">Adult</option>
                  </select>
                </div>

                <div className="input-group">
                  <label>THEIR INTEREST</label>

                  <select
                    name="interest"
                    value={form.interest}
                    onChange={handleChange}
                  >
                    <option value="fashion">Fashion</option>
                    <option value="technology">Technology</option>
                    <option value="gaming">Gaming</option>
                    <option value="professional">Professional</option>
                    <option value="beauty">Beauty</option>
                    <option value="nature">Nature</option>
                    <option value="memory">Memory</option>
                  </select>
                </div>

                <div className="input-group">
                  <label>YOUR BUDGET (₹)</label>

                  <input
                    type="number"
                    name="budget"
                    min="1"
                    max="1000000"
                    value={form.budget}
                    onChange={handleChange}
                    required
                  />
                </div>

              </div>

              <button
                className="find-button"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <RefreshCw className="spin" size={18} />
                    Finding Your Gifts...
                  </>
                ) : (
                  <>
                    Find My Perfect Gift
                    <Sparkles size={18} />
                  </>
                )}
              </button>
            </form>

            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            {loading && (
              <div className="loading-state">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                >
                  <Gift size={38} />
                </motion.div>

                <h3>Finding Something Special...</h3>
                <p>Our recommendation engine is working.</p>
              </div>
            )}

            {!loading && gifts.length === 0 && !error && (
              <p className="helper-text">
                <Sparkles size={15} />
                Your perfect gift is just one click away.
              </p>
            )}
          </div>
        </section>

        {/* ALL GIFTS GALLERY */}

        {gifts.length > 0 && (
          <section className="gallery-section" id="results">
            <div className="section-heading">
              <div className="eyebrow">
                <ShoppingBag size={16} />
                YOUR PERSONAL COLLECTION
              </div>

              <h2>
                Discover Your <span>Gifts.</span>
              </h2>

              <p>
                Explore all your AI-powered recommendations.
              </p>
            </div>

            <div className="gallery-toolbar">
              <div className="gallery-count">
                <Gift size={19} />
                {filteredGifts.length} Gifts Found
              </div>

              <button
                className={`filter-toggle ${showWishlistOnly ? "active" : ""}`}
                onClick={() => setShowWishlistOnly(!showWishlistOnly)}
                type="button"
              >
                <Heart size={16} />
                Wishlist Only
              </button>
            </div>

            <div className="search-bar">
              <Search size={19} />

              <input
                type="text"
                placeholder="Search your favourite gifts..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              {search && (
                <button onClick={() => setSearch("")} type="button">
                  <X size={17} />
                </button>
              )}
            </div>

            <div className="category-filters">
              <Filter size={17} />

              {categories.map((category) => (
                <button
                  key={category}
                  className={
                    activeCategory === category ? "active" : ""
                  }
                  onClick={() => setActiveCategory(category)}
                  type="button"
                >
                  {category}
                </button>
              ))}
            </div>

            <AnimatePresence mode="popLayout">
              {filteredGifts.length > 0 ? (
                <div className="gift-results">
                  {filteredGifts.map((gift, index) => (
                    <GiftCard
                      gift={gift}
                      index={index}
                      key={`${gift.gift_name}-${gift.price}-${index}`}
                    />
                  ))}
                </div>
              ) : (
                <motion.div
                  className="empty-result"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <Gift size={35} />
                  <h3>No gifts found</h3>
                  <p>Try changing your search or filters.</p>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              className="reset-button"
              type="button"
              onClick={() => {
                setGifts([]);
                setSearch("");
                setActiveCategory("All");
                setShowWishlistOnly(false);
                setError("");
                notify("Recommendations cleared");
              }}
            >
              <Trash2 size={16} />
              Clear Recommendations
            </button>
          </section>
        )}

        {/* WISHLIST */}

        <section className="wishlist-section" id="wishlist">
          <div className="section-heading">
            <div className="eyebrow">
              <Heart size={16} />
              YOUR FAVOURITES
            </div>

            <h2>
              Your <span>Wishlist.</span>
            </h2>

            <p>Your favourite gifts, all in one place.</p>
          </div>

          {wishlist.length === 0 ? (
            <div className="wishlist-empty">
              <Heart size={42} />

              <h3>Your wishlist is waiting!</h3>

              <p>Save your favourite gifts to see them here.</p>

              <a href="#recommend" className="hero-button">
                Explore Gifts
                <ArrowRight size={17} />
              </a>
            </div>
          ) : (
            <div className="gift-results">
              {wishlist.map((gift, index) => (
                <motion.article
                  className="gift-result wishlist-item"
                  key={`${gift.gift_name}-${gift.price}-${index}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <button
                    className="wishlist-button saved"
                    onClick={() => toggleWishlist(gift)}
                    type="button"
                  >
                    <Heart size={20} fill="currentColor" />
                  </button>

                  <GiftImage giftName={gift.gift_name} />

                  <span className="gift-category">
                    {gift.category}
                  </span>

                  <h3>{gift.gift_name}</h3>

                  <p className="gift-price">
                    ₹{Number(gift.price).toLocaleString("en-IN")}
                  </p>

                  <button
                    className="remove-wishlist"
                    onClick={() => toggleWishlist(gift)}
                    type="button"
                  >
                    <Trash2 size={15} />
                    Remove
                  </button>
                </motion.article>
              ))}
            </div>
          )}
        </section>

        {/* ABOUT */}

        <section className="about-section" id="about">
          <div className="eyebrow">
            <CalendarDays size={16} />
            A NEW YEAR EXPERIENCE
          </div>

          <h2>
            Because Every Gift <span>Tells a Story.</span>
          </h2>

          <p>
            NEWYEAR GIFT AI 2027 brings intelligent gift
            recommendations, thoughtful experiences and
            personalized gifting together in one place.
            Make every celebration unforgettable.
          </p>

          <a href="#recommend" className="hero-button">
            Start Discovering
            <ArrowRight size={17} />
          </a>
        </section>

      </main>

      {/* FOOTER */}

      <footer>
        <div className="brand">
          <Gift size={21} />
          NEWYEAR <span className="gold">GIFT AI</span>
        </div>

        <p>Made with ❤️ for a magical 2027.</p>

        <span>© 2026–2027 NEWYEAR GIFT AI</span>
      </footer>

    </div>
  );
}

export default App;