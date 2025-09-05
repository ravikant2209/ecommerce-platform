// PWA E-commerce Platform - Main JavaScript
class ShopSmartPWA {
  constructor() {
    this.cart = [];
    this.products = [];
    this.deals = [];
    this.isOnline = navigator.onLine;
    this.deferredPrompt = null;
    this.notificationCount = 0;

    this.init();
  }

  init() {
    this.setupEventListeners();
    this.loadProducts();
    this.loadDeals();
    this.setupOfflineDetection();
    this.setupInstallPrompt();
    this.setupNotifications();
    this.hideLoadingScreen();
    this.updateCartBadge();
  }

  setupEventListeners() {
    // Navigation
    document
      .getElementById("menu-btn")
      .addEventListener("click", () => this.toggleMobileMenu());
    document
      .getElementById("close-menu-btn")
      .addEventListener("click", () => this.toggleMobileMenu());

    // Cart
    document
      .getElementById("cart-btn")
      .addEventListener("click", () => this.toggleCart());
    document
      .getElementById("close-cart-btn")
      .addEventListener("click", () => this.toggleCart());
    document
      .getElementById("cart-overlay")
      .addEventListener("click", () => this.toggleCart());
    document
      .getElementById("checkout-btn")
      .addEventListener("click", () => this.checkout());

    // Search
    document
      .getElementById("search-btn")
      .addEventListener("click", () => this.searchProducts());
    document
      .getElementById("search-input")
      .addEventListener("keypress", (e) => {
        if (e.key === "Enter") this.searchProducts();
      });

    // Notifications
    document
      .getElementById("notifications-btn")
      .addEventListener("click", () => this.showNotifications());

    // Install prompt
    document
      .getElementById("install-btn")
      .addEventListener("click", () => this.installPWA());
    document
      .getElementById("dismiss-install-btn")
      .addEventListener("click", () => this.dismissInstallPrompt());

    // Toast notifications
    document
      .getElementById("toast-close")
      .addEventListener("click", () => this.hideToast());

    // Category filters
    document.querySelectorAll(".category-card").forEach((card) => {
      card.addEventListener("click", (e) =>
        this.filterByCategory(e.currentTarget.dataset.category)
      );
    });

    // Sort products
    document
      .getElementById("sort-select")
      .addEventListener("change", (e) => this.sortProducts(e.target.value));

    // Load more products
    document
      .getElementById("load-more-btn")
      .addEventListener("click", () => this.loadMoreProducts());

    // Explore button
    document
      .getElementById("explore-btn")
      .addEventListener("click", () => this.scrollToSection("#products"));

    // Mobile menu links
    document.querySelectorAll(".mobile-menu-items a").forEach((link) => {
      link.addEventListener("click", (e) => {
        const link = e.target.closest(".mobile-menu a");
        if (link) {
          e.preventDefault();
          this.toggleMobileMenu();
          this.scrollToSection(link.getAttribute("href"));
        }
      });
    });

    // Newsletter form
    document
      .getElementById("newsletter-form")
      .addEventListener("submit", (e) => this.handleNewsletterSubmit(e));

    // Mobile menu overlay
    document
      .getElementById("mobile-menu-overlay")
      .addEventListener("click", () => this.toggleMobileMenu());
  }

  // Loading Screen
  hideLoadingScreen() {
    setTimeout(() => {
      const loadingScreen = document.getElementById("loading-screen");
      loadingScreen.classList.add("hidden");
      setTimeout(() => {
        loadingScreen.style.display = "none";
      }, 350);
    }, 1500);
  }

  // Mobile Menu
  toggleMobileMenu() {
    const mobileMenu = document.getElementById("mobile-menu");
    const mobileMenuOverlay = document.getElementById("mobile-menu-overlay");
    const body = document.body;

    mobileMenu.classList.toggle("open");
    mobileMenuOverlay.classList.toggle("show");

    // Prevent body scroll when menu is open
    if (mobileMenu.classList.contains("open")) {
      body.style.overflow = "hidden";
    } else {
      body.style.overflow = "";
    }
  }

  // Cart Management
  toggleCart() {
    const cartSidebar = document.getElementById("cart-sidebar");
    const cartOverlay = document.getElementById("cart-overlay");

    cartSidebar.classList.toggle("open");
    cartOverlay.classList.toggle("show");

    if (cartSidebar.classList.contains("open")) {
      this.renderCart();
    }
  }

  addToCart(product) {
    const existingItem = this.cart.find((item) => item.id === product.id);

    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      this.cart.push({ ...product, quantity: 1 });
    }

    this.updateCartBadge();
    this.saveCartToStorage();
    this.showToast(`${product.name} added to cart!`);

    // Update cart display if open
    if (document.getElementById("cart-sidebar").classList.contains("open")) {
      this.renderCart();
    }
  }

  removeFromCart(productId) {
    this.cart = this.cart.filter((item) => item.id !== productId);
    this.updateCartBadge();
    this.saveCartToStorage();
    this.renderCart();
    this.showToast("Item removed from cart");
  }

  updateQuantity(productId, newQuantity) {
    const item = this.cart.find((item) => item.id === productId);
    if (item) {
      if (newQuantity <= 0) {
        this.removeFromCart(productId);
      } else {
        item.quantity = newQuantity;
        this.updateCartBadge();
        this.saveCartToStorage();
        this.renderCart();
      }
    }
  }

  renderCart() {
    const cartItems = document.getElementById("cart-items");
    const cartTotal = document.getElementById("cart-total");

    if (this.cart.length === 0) {
      cartItems.innerHTML =
        '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">Your cart is empty</p>';
      cartTotal.textContent = "$0.00";
      return;
    }

    cartItems.innerHTML = this.cart
      .map(
        (item) => `
            <div class="cart-item">
                <div class="cart-item-image">${item.emoji || "📦"}</div>
                <div class="cart-item-info">
                    <div class="cart-item-title">${item.name}</div>
                    <div class="cart-item-price">$${item.price.toFixed(2)}</div>
                </div>
                <div class="cart-item-quantity">
                    <button class="quantity-btn" onclick="app.updateQuantity(${
                      item.id
                    }, ${item.quantity - 1})">-</button>
                    <span>${item.quantity}</span>
                    <button class="quantity-btn" onclick="app.updateQuantity(${
                      item.id
                    }, ${item.quantity + 1})">+</button>
                </div>
            </div>
        `
      )
      .join("");

    const total = this.cart.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    cartTotal.textContent = `$${total.toFixed(2)}`;
  }

  updateCartBadge() {
    const badge = document.getElementById("cart-badge");
    const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = totalItems;
    badge.style.display = totalItems > 0 ? "block" : "none";
  }

  saveCartToStorage() {
    localStorage.setItem("shopsmart-cart", JSON.stringify(this.cart));
  }

  loadCartFromStorage() {
    const savedCart = localStorage.getItem("shopsmart-cart");
    if (savedCart) {
      this.cart = JSON.parse(savedCart);
      this.updateCartBadge();
    }
  }

  checkout() {
    if (this.cart.length === 0) {
      this.showToast("Your cart is empty!");
      return;
    }

    this.showToast("Checkout functionality coming soon!");
    // Here you would integrate with a payment processor
  }

  // Product Management
  async loadProducts() {
    // Simulate API call with mock data
    const mockProducts = [
      {
        id: 1,
        name: "Wireless Headphones",
        price: 89.99,
        category: "electronics",
        emoji: "🎧",
        rating: 4.5,
        badge: "Popular",
      },
      {
        id: 2,
        name: "Smart Watch",
        price: 199.99,
        category: "electronics",
        emoji: "⌚",
        rating: 4.3,
        badge: "New",
      },
      {
        id: 3,
        name: "Running Shoes",
        price: 129.99,
        category: "sports",
        emoji: "👟",
        rating: 4.7,
        badge: "Best Seller",
      },
      {
        id: 4,
        name: "Yoga Mat",
        price: 29.99,
        category: "sports",
        emoji: "🧘",
        rating: 4.2,
      },
      {
        id: 5,
        name: "Coffee Maker",
        price: 79.99,
        category: "home",
        emoji: "☕",
        rating: 4.4,
      },
      {
        id: 6,
        name: "Plant Pot Set",
        price: 39.99,
        category: "home",
        emoji: "🪴",
        rating: 4.1,
      },
      {
        id: 7,
        name: "Denim Jacket",
        price: 89.99,
        category: "fashion",
        emoji: "🧥",
        rating: 4.6,
      },
      {
        id: 8,
        name: "Sunglasses",
        price: 59.99,
        category: "fashion",
        emoji: "🕶️",
        rating: 4.3,
      },
    ];

    this.products = mockProducts;
    this.renderProducts();
  }

  renderProducts(productsToRender = this.products) {
    const productsGrid = document.getElementById("products-grid");

    productsGrid.innerHTML = productsToRender
      .map(
        (product) => `
            <div class="product-card" onclick="app.showProductDetails(${
              product.id
            })">
                <div class="product-image">
                    <div style="font-size: 4rem;">${product.emoji}</div>
                    ${
                      product.badge
                        ? `<div class="product-badge">${product.badge}</div>`
                        : ""
                    }
                </div>
                <div class="product-info">
                    <h3 class="product-title">${product.name}</h3>
                    <div class="product-rating">
                        <span class="stars">${"★".repeat(
                          Math.floor(product.rating)
                        )}${"☆".repeat(5 - Math.floor(product.rating))}</span>
                        <span class="rating-text">(${product.rating})</span>
                    </div>
                    <div class="product-price">$${product.price.toFixed(
                      2
                    )}</div>
                    <button class="add-to-cart-btn" onclick="event.stopPropagation(); app.addToCart(${JSON.stringify(
                      product
                    ).replace(/"/g, "&quot;")})">
                        Add to Cart
                    </button>
                </div>
            </div>
        `
      )
      .join("");
  }

  showProductDetails(productId) {
    const product = this.products.find((p) => p.id === productId);
    if (product) {
      this.showToast(`Viewing ${product.name} - $${product.price.toFixed(2)}`);
    }
  }

  filterByCategory(category) {
    const filteredProducts =
      category === "all"
        ? this.products
        : this.products.filter((product) => product.category === category);

    this.renderProducts(filteredProducts);
    this.scrollToSection("#products");
    this.showToast(`Showing ${category} products`);
  }

  sortProducts(sortType) {
    let sortedProducts = [...this.products];

    switch (sortType) {
      case "price-low":
        sortedProducts.sort((a, b) => a.price - b.price);
        break;
      case "price-high":
        sortedProducts.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        sortedProducts.sort((a, b) => b.id - a.id);
        break;
      case "popular":
      default:
        sortedProducts.sort((a, b) => b.rating - a.rating);
        break;
    }

    this.renderProducts(sortedProducts);
  }

  searchProducts() {
    const searchTerm = document
      .getElementById("search-input")
      .value.toLowerCase()
      .trim();

    if (!searchTerm) {
      this.renderProducts();
      return;
    }

    const filteredProducts = this.products.filter(
      (product) =>
        product.name.toLowerCase().includes(searchTerm) ||
        product.category.toLowerCase().includes(searchTerm)
    );

    this.renderProducts(filteredProducts);
    this.showToast(
      `Found ${filteredProducts.length} products for "${searchTerm}"`
    );
  }

  loadMoreProducts() {
    // Simulate loading more products
    this.showToast("Loading more products...");
    setTimeout(() => {
      this.showToast("More products loaded!");
    }, 1000);
  }

  // Deals Management
  async loadDeals() {
    const mockDeals = [
      {
        id: 1,
        title: "Flash Sale",
        description: "Up to 50% off electronics",
        price: "From $29.99",
        emoji: "⚡",
      },
      {
        id: 2,
        title: "Weekend Special",
        description: "Free shipping on orders over $50",
        price: "Free Shipping",
        emoji: "🚚",
      },
      {
        id: 3,
        title: "New Customer",
        description: "Get 20% off your first order",
        price: "20% Off",
        emoji: "🎉",
      },
    ];

    this.deals = mockDeals;
    this.renderDeals();
  }

  renderDeals() {
    const dealsGrid = document.getElementById("deals-grid");

    dealsGrid.innerHTML = this.deals
      .map(
        (deal) => `
            <div class="deal-card">
                <div class="deal-content">
                    <div style="font-size: 3rem; margin-bottom: 1rem;">${deal.emoji}</div>
                    <h3 class="deal-title">${deal.title}</h3>
                    <p class="deal-description">${deal.description}</p>
                    <div class="deal-price">${deal.price}</div>
                    <button class="deal-btn" onclick="app.claimDeal(${deal.id})">Claim Deal</button>
                </div>
            </div>
        `
      )
      .join("");
  }

  claimDeal(dealId) {
    this.showToast("Deal claimed! Check your email for details.");
    this.notificationCount++;
    this.updateNotificationBadge();
  }

  // Offline Detection
  setupOfflineDetection() {
    const offlineIndicator = document.getElementById("offline-indicator");

    window.addEventListener("online", () => {
      this.isOnline = true;
      offlineIndicator.classList.remove("show");
      this.showToast("You are back online!");
    });

    window.addEventListener("offline", () => {
      this.isOnline = false;
      offlineIndicator.classList.add("show");
      this.showToast("You are offline. Some features may be limited.");
    });

    // Initial check
    if (!this.isOnline) {
      offlineIndicator.classList.add("show");
    }
  }

  // PWA Install Prompt
  setupInstallPrompt() {
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.showInstallPrompt();
    });
  }

  showInstallPrompt() {
    const installPrompt = document.getElementById("install-prompt");
    installPrompt.classList.add("show");
  }

  async installPWA() {
    if (!this.deferredPrompt) {
      this.showToast("Installation not available");
      return;
    }

    this.deferredPrompt.prompt();
    const { outcome } = await this.deferredPrompt.userChoice;

    if (outcome === "accepted") {
      this.showToast("PWA installed successfully!");
    } else {
      this.showToast("Installation cancelled");
    }

    this.deferredPrompt = null;
    this.dismissInstallPrompt();
  }

  dismissInstallPrompt() {
    const installPrompt = document.getElementById("install-prompt");
    installPrompt.classList.remove("show");
  }

  // Push Notifications
  setupNotifications() {
    if ("Notification" in window) {
      Notification.requestPermission();
    }
  }

  showNotifications() {
    this.showToast(`You have ${this.notificationCount} new notifications`);
    this.notificationCount = 0;
    this.updateNotificationBadge();
  }

  updateNotificationBadge() {
    const badge = document.getElementById("notification-badge");
    badge.textContent = this.notificationCount;
    badge.style.display = this.notificationCount > 0 ? "block" : "none";
  }

  // Newsletter Handling
  handleNewsletterSubmit(e) {
    e.preventDefault();
    const emailInput = document.getElementById("newsletter-email");
    const email = emailInput.value.trim();

    if (!email) {
      this.showToast("Please enter an email address.");
      return;
    }

    if (!this.validateEmail(email)) {
      this.showToast("Please enter a valid email address.");
      return;
    }

    this.showToast(`Thank you for subscribing, ${email}!`);
    emailInput.value = "";
  }

  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Utility Functions
  scrollToSection(selector) {
    const element = document.querySelector(selector);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  }

  showToast(message, duration = 3000) {
    const toast = document.getElementById("notification-toast");
    const toastMessage = document.getElementById("toast-message");

    toastMessage.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
      this.hideToast();
    }, duration);
  }

  hideToast() {
    const toast = document.getElementById("notification-toast");
    toast.classList.remove("show");
  }

  // Service Worker Registration
  registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          console.log("SW registered: ", registration);
        })
        .catch((registrationError) => {
          console.log("SW registration failed: ", registrationError);
        });
    }
  }
}

// Initialize the app when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.app = new ShopSmartPWA();
  app.loadCartFromStorage();
  app.registerServiceWorker();
});

// Handle keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey) {
    switch (e.key) {
      case "k":
        e.preventDefault();
        document.getElementById("search-input").focus();
        break;
      case "b":
        e.preventDefault();
        app.toggleCart();
        break;
    }
  }
});

// Handle visibility change for notifications
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    app.notificationCount = 0;
    app.updateNotificationBadge();
  }
});
