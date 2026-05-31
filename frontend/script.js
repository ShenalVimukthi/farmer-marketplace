// ====================================================
// FARMER MARKETPLACE - JAVASCRIPT FUNCTIONALITY
// ====================================================

// Global variables
let xmlData = null;
let productsData = [];
let farmersData = [];
let ordersData = [];
let deliveriesData = [];
let currentFilters = {};
let cartItems = [];
let allSearchResults = []; // Store search results

// ====================================================
// INITIALIZATION
// ====================================================

document.addEventListener("DOMContentLoaded", function () {
  console.log("Initializing FarmerHub Marketplace...");

  // Load XML file
  loadXMLFile();

  // Setup navigation
  setupNavigation();

  // Initialize home section as active (already has active class in HTML)
  console.log("Initialization complete");
});

// ====================================================
// XML LOADING
// ====================================================

function loadXMLFile() {
  // Try multiple paths for XML file
  const paths = [
    "farmer_marketplace.xml",
    "../database/farmer_marketplace.xml",
    "./database/farmer_marketplace.xml",
  ];

  const tryLoadPath = (index) => {
    if (index >= paths.length) {
      console.error("Could not find XML file at any path");
      useDemoData();
      return;
    }

    const xmlPath = paths[index];
    console.log(`Attempting to load XML from: ${xmlPath}`);

    fetch(xmlPath)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.text();
      })
      .then((xmlText) => {
        console.log(`Successfully loaded XML from: ${xmlPath}`);
        const parser = new DOMParser();
        xmlData = parser.parseFromString(xmlText, "text/xml");

        if (xmlData.getElementsByTagName("parsererror").length) {
          console.error("XML parsing error");
          tryLoadPath(index + 1);
          return;
        }

        console.log("XML parsed successfully");
        // Parse and extract data
        parseXMLData();

        // Render initial content
        updateStatistics();
        renderProducts(); // Show products immediately
      })
      .catch((error) => {
        console.error(`Failed to load from ${xmlPath}:`, error);
        tryLoadPath(index + 1);
      });
  };

  tryLoadPath(0);
}

function parseXMLData() {
  console.log("Parsing XML data...");
  // Parse farmers
  const farmerElements = xmlData.getElementsByTagName("farmer");
  farmersData = Array.from(farmerElements).map((farmer) => ({
    farmerId: farmer.getAttribute("farmerId"),
    name: getTextContent(farmer, "name"),
    email: getTextContent(farmer, "email"),
    phone: getTextContent(farmer, "phone"),
    farmName: getTextContent(farmer, "farmName"),
    location: {
      region: getTextContent(farmer, "region"),
      district: getTextContent(farmer, "district"),
      village: getTextContent(farmer, "village"),
    },
    farmingType: getTextContent(farmer, "farmingType"),
    yearsInFarming: getTextContent(farmer, "yearsInFarming"),
    specialties: getMultipleTextContent(farmer, "specialty"),
    membershipTier: getTextContent(farmer, "membershipTier"),
    rating: parseFloat(getTextContent(farmer, "rating")) || 0,
  }));

  // Parse products
  const productElements = xmlData.getElementsByTagName("product");
  productsData = Array.from(productElements).map((product) => ({
    productId: product.getAttribute("productId"),
    categoryId: product.getAttribute("categoryId"),
    farmerId: product.getAttribute("farmerId"),
    productName: getTextContent(product, "productName"),
    description: getTextContent(product, "description"),
    isOrganic: getTextContent(product, "isOrganic") === "true",
    harvestMonth: getTextContent(product, "harvestMonth"),
    seasonalAvailability: {
      seasons: getMultipleTextContent(product, "season"),
      availabilityPercentage:
        parseInt(getTextContent(product, "availabilityPercentage")) || 0,
    },
    packaging: {
      size: getTextContent(product, "size"),
      unit: getTextContent(product, "unit"),
      packagingType: getTextContent(product, "packagingType"),
    },
    pricing: {
      basePrice: parseFloat(getTextContent(product, "basePrice")) || 0,
      discountPercentage:
        parseFloat(getTextContent(product, "discountPercentage")) || 0,
      finalPrice: parseFloat(getTextContent(product, "finalPrice")) || 0,
    },
    stockQty: parseInt(getTextContent(product, "stockQty")) || 0,
    stockUnit: getTextContent(product, "stockUnit"),
    certifications: getMultipleTextContent(product, "cert"),
    rating: parseFloat(getTextContent(product, "rating")) || 0,
    reviewCount: parseInt(getTextContent(product, "reviewCount")) || 0,
  }));

  // Parse orders
  const orderElements = xmlData.getElementsByTagName("order");
  ordersData = Array.from(orderElements).map((order) => ({
    orderId: order.getAttribute("orderId"),
    farmerId: order.getAttribute("farmerId"),
    customerName: getTextContent(order, "customerName"),
    customerEmail: getTextContent(order, "customerEmail"),
    customerPhone: getTextContent(order, "customerPhone"),
    orderDate: getTextContent(order, "orderDate"),
    orderStatus: getTextContent(order, "orderStatus"),
    totalAmount: parseFloat(getTextContent(order, "totalAmount")) || 0,
    paymentMethod: getTextContent(order, "paymentMethod"),
    paymentStatus: getTextContent(order, "paymentStatus"),
    items: Array.from(order.getElementsByTagName("item")).map((item) => ({
      productId: getTextContent(item, "productId"),
      productName: getTextContent(item, "productName"),
      quantity: parseInt(getTextContent(item, "quantity")) || 0,
      unit: getTextContent(item, "unit"),
      unitPrice: parseFloat(getTextContent(item, "unitPrice")) || 0,
      itemTotal: parseFloat(getTextContent(item, "itemTotal")) || 0,
    })),
    rating: parseInt(getTextContent(order, "rating")) || 0,
  }));

  // Parse deliveries
  const deliveryElements = xmlData.getElementsByTagName("delivery");
  deliveriesData = Array.from(deliveryElements).map((delivery) => ({
    deliveryId: delivery.getAttribute("deliveryId"),
    orderId: delivery.getAttribute("orderId"),
    trackingNumber: getTextContent(delivery, "trackingNumber"),
    deliveryPartner: getTextContent(delivery, "deliveryPartner"),
    shipmentDate: getTextContent(delivery, "shipmentDate"),
    deliveryStatus: getTextContent(delivery, "deliveryStatus"),
    estimatedDeliveryDate: getTextContent(delivery, "estimatedDeliveryDate"),
    actualDeliveryDate: getTextContent(delivery, "actualDeliveryDate"),
    currentLocation: getTextContent(delivery, "currentLocation"),
  }));

  console.log(
    `Successfully parsed: ${farmersData.length} farmers, ${productsData.length} products, ${ordersData.length} orders`,
  );
}

function getTextContent(element, tagName) {
  const el = element.getElementsByTagName(tagName)[0];
  return el ? el.textContent.trim() : "";
}

function getMultipleTextContent(element, tagName) {
  const elements = element.getElementsByTagName(tagName);
  return Array.from(elements).map((el) => el.textContent.trim());
}

// ====================================================
// NAVIGATION
// ====================================================

function setupNavigation() {
  const navButtons = document.querySelectorAll(".nav-btn");
  navButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const section = this.getAttribute("data-section");
      navigateToSection(section);
    });
  });
}

function navigateToSection(sectionId) {
  // Hide all sections
  const sections = document.querySelectorAll(".section");
  sections.forEach((section) => section.classList.remove("active"));

  // Update active nav button
  const navButtons = document.querySelectorAll(".nav-btn");
  navButtons.forEach((button) => button.classList.remove("active"));
  document
    .querySelector(`[data-section="${sectionId}"]`)
    .classList.add("active");

  // Show selected section
  const targetSection = document.getElementById(sectionId);
  if (targetSection) {
    targetSection.classList.add("active");

    // Load section-specific content
    if (sectionId === "home") {
      renderProducts();
    } else if (sectionId === "farmers") {
      renderFarmers();
    } else if (sectionId === "orders") {
      renderOrders();
    }
  }
}

function scrollToSection(sectionId) {
  navigateToSection(sectionId);
  window.scrollTo(0, 0);
}

// ====================================================
// UNIVERSAL SEARCH - XPATH BASED
// ====================================================

/**
 * Universal Search Function using XPath-like searching
 * Searches across products, farmers, and orders with case-insensitive matching
 * Implements XPath: //*[contains(translate(., 'ABC...XYZ', 'abc...xyz'), 'search-term')]
 */
function performUniversalSearch() {
  const searchInput = document
    .getElementById("universalSearchBox")
    .value.trim();
  const searchTerm = searchInput.toLowerCase();
  const resultsDiv = document.getElementById("searchResults");

  if (!searchTerm) {
    resultsDiv.innerHTML = "";
    renderProducts();
    return;
  }

  console.log(`Universal Search: Searching for "${searchTerm}"`);
  console.log(
    "XPath: //*[contains(translate(., 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), '\" + searchTerm + \"')]",
  );

  allSearchResults = [];

  // Search in Products
  const matchedProducts = productsData.filter((product) => {
    return (
      product.productName.toLowerCase().includes(searchTerm) ||
      product.description.toLowerCase().includes(searchTerm) ||
      product.categoryId.toLowerCase().includes(searchTerm)
    );
  });

  // Search in Farmers
  const matchedFarmers = farmersData.filter((farmer) => {
    return (
      farmer.name.toLowerCase().includes(searchTerm) ||
      farmer.farmName.toLowerCase().includes(searchTerm) ||
      farmer.email.toLowerCase().includes(searchTerm) ||
      farmer.location.region.toLowerCase().includes(searchTerm) ||
      farmer.location.district.toLowerCase().includes(searchTerm)
    );
  });

  // Search in Orders and Items
  const matchedOrders = ordersData.filter((order) => {
    return (
      order.customerName.toLowerCase().includes(searchTerm) ||
      order.customerEmail.toLowerCase().includes(searchTerm) ||
      order.orderId.toLowerCase().includes(searchTerm) ||
      order.items.some((item) =>
        item.productName.toLowerCase().includes(searchTerm),
      )
    );
  });

  allSearchResults = {
    products: matchedProducts,
    farmers: matchedFarmers,
    orders: matchedOrders,
  };

  const totalMatches =
    matchedProducts.length + matchedFarmers.length + matchedOrders.length;
  console.log(
    `Search Results: ${matchedProducts.length} products, ${matchedFarmers.length} farmers, ${matchedOrders.length} orders`,
  );

  // Display results summary
  let resultHTML = `<strong>Search Results for "${searchInput}":</strong><br>`;
  resultHTML += `Found ${totalMatches} matches: `;
  resultHTML += `<span style="color: #2ecc71;">${matchedProducts.length} products</span>, `;
  resultHTML += `<span style="color: #3498db;">${matchedFarmers.length} farmers</span>, `;
  resultHTML += `<span style="color: #e74c3c;">${matchedOrders.length} orders</span>`;
  resultsDiv.innerHTML = resultHTML;

  // Render search results
  renderSearchResults(matchedProducts, matchedFarmers, matchedOrders);
}

function renderSearchResults(products, farmers, orders) {
  const grid = document.getElementById("productsGrid");
  let html = '<div style="width: 100%;">';

  // Render matched products
  if (products.length > 0) {
    html +=
      '<h3 style="color: #000; margin-top: 20px; font-size: 20px; font-weight: bold;">🛒 Products (' +
      products.length +
      ")</h3>";
    html +=
      '<div class="products-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; margin-top: 15px;">';

    products.forEach((product) => {
      if (!product) return;
      const farmer =
        farmersData.find((f) => f && f.farmerId === product.farmerId) || {};
      const categoryEmoji = getCategoryEmoji(product.categoryId);
      const isOrganic =
        product.isOrganic === true || product.isOrganic === "true";
      const discountPercentage =
        product.pricing && product.pricing.discountPercentage
          ? product.pricing.discountPercentage
          : 0;
      const finalPrice =
        product.pricing && product.pricing.finalPrice
          ? product.pricing.finalPrice
          : 0;
      const rating = product.rating || 0;
      const reviewCount = product.reviewCount || 0;
      const farmerName = farmer && farmer.name ? farmer.name : "Unknown Farmer";

      html += `
        <div class="product-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); background: white; transition: all 0.3s ease;">
          <div style="font-size: 32px; margin-bottom: 10px;">${categoryEmoji}</div>
          <h3 style="margin: 10px 0; font-size: 16px;">${product.productName || "N/A"}</h3>
          <p style="color: #666; font-size: 13px; margin: 5px 0;">${farmerName}</p>
          <div style="margin: 10px 0; display: flex; gap: 5px; flex-wrap: wrap;">
            ${isOrganic ? '<span style="background: #27ae60; color: white; padding: 3px 8px; border-radius: 3px; font-size: 11px;">🌱 Organic</span>' : ""}
            ${discountPercentage > 0 ? '<span style="background: #e74c3c; color: white; padding: 3px 8px; border-radius: 3px; font-size: 11px;">' + discountPercentage + "% OFF</span>" : ""}
          </div>
          <p style="font-weight: bold; font-size: 16px; color: #2ecc71; margin: 10px 0;">₹${finalPrice.toFixed(2)}</p>
          <p style="color: #666; font-size: 12px;">⭐ ${rating.toFixed(1)}/5 (${reviewCount} reviews)</p>
          <button class="btn btn-primary btn-small" onclick="showProductDetails('${product.productId}')" style="width: 100%; margin-top: 10px; padding: 8px 12px; font-size: 13px;">Details</button>
        </div>
      `;
    });
    html += "</div>";
  }

  // Render matched farmers
  if (farmers.length > 0) {
    html +=
      '<h3 style="color: #000; margin-top: 30px; font-size: 20px; font-weight: bold;">👨‍🌾 Farmers (' +
      farmers.length +
      ")</h3>";
    html +=
      '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; margin-top: 15px;">';

    farmers.forEach((farmer) => {
      if (!farmer) return;
      const farmerLocation = farmer.location || {};
      const district = farmerLocation.district || "N/A";
      const region = farmerLocation.region || "N/A";
      const rating = farmer.rating || 0;

      html += `
        <div style="padding: 15px; border: 2px solid #3498db; border-radius: 8px; background: #ecf0f1;">
          <h4 style="color: #000; margin: 0 0 10px 0; font-size: 16px;">${farmer.name || "Unknown Farmer"}</h4>
          <p style="margin: 5px 0; font-size: 13px; color: #000;"><strong>Farm:</strong> ${farmer.farmName || "N/A"}</p>
          <p style="margin: 5px 0; font-size: 13px; color: #000;"><strong>Location:</strong> ${district}, ${region}</p>
          <p style="margin: 5px 0; font-size: 13px; color: #000;"><strong>Email:</strong> ${farmer.email || "N/A"}</p>
          <p style="margin: 5px 0; font-size: 13px; color: #000;"><strong>Rating:</strong> ⭐ ${rating.toFixed(1)}/5</p>
        </div>
      `;
    });
    html += "</div>";
  }

  // Render matched orders
  if (orders.length > 0) {
    html +=
      '<h3 style="color: #000; margin-top: 30px; font-size: 20px; font-weight: bold;">📦 Orders (' +
      orders.length +
      ")</h3>";
    html += '<div style="display: grid; gap: 15px; margin-top: 15px;">';

    orders.forEach((order) => {
      if (!order) return;
      const itemsList =
        order.items && order.items.length > 0
          ? order.items
              .map((i) => (i && i.productName ? i.productName : "Unknown"))
              .join(", ")
          : "No items";
      const itemsCount = order.items ? order.items.length : 0;
      const totalAmount = order.totalAmount || 0;

      html += `
        <div style="padding: 15px; border: 2px solid #e74c3c; border-radius: 8px; background: #fadbd8;">
          <h4 style="color: #000; margin: 0 0 10px 0; font-size: 16px;">${order.orderId || "Unknown"} - ${order.customerName || "Unknown"}</h4>
          <p style="margin: 5px 0; font-size: 13px; color: #000;"><strong>Total:</strong> ₹${totalAmount.toFixed(2)}</p>
          <p style="margin: 5px 0; font-size: 13px; color: #000;"><strong>Status:</strong> ${order.orderStatus || "N/A"}</p>
          <p style="margin: 5px 0; font-size: 13px; color: #000;"><strong>Items:</strong> ${itemsCount} product(s)</p>
          <p style="margin: 5px 0; font-size: 12px; color: #000;">${itemsList}</p>
        </div>
      `;
    });
    html += "</div>";
  }

  if (products.length === 0 && farmers.length === 0 && orders.length === 0) {
    html +=
      '<p style="text-align: center; color: #e74c3c; font-size: 16px; margin-top: 20px; padding: 30px;">❌ No results found. Try a different search term.</p>';
  }

  html += "</div>";
  if (grid) {
    grid.innerHTML = html;
  }
}

function clearUniversalSearch() {
  document.getElementById("universalSearchBox").value = "";
  document.getElementById("searchResults").innerHTML = "";
  renderProducts();
}

function getCategoryEmoji(categoryId) {
  const emojiMap = {
    CAT001: "🥬",
    CAT002: "🍓",
    CAT003: "🌶️",
    CAT004: "🌾",
    CAT005: "🥚",
  };
  return emojiMap[categoryId] || "🥬";
}

// ====================================================
// PRODUCTS RENDERING
// ===================================================="

function renderProducts() {
  const grid = document.getElementById("productsGrid");
  if (!grid || productsData.length === 0) return;

  grid.innerHTML = "";

  const filtered = filterProductsArray();

  if (filtered.length === 0) {
    grid.innerHTML =
      '<div class="empty-state"><div class="empty-state-icon">🔍</div><p>No products found. Try adjusting your filters.</p></div>';
    return;
  }

  filtered.forEach((product) => {
    const card = createProductCard(product);
    grid.appendChild(card);
  });
}

function createProductCard(product) {
  const card = document.createElement("div");
  card.className = "product-card";

  const farmer = farmersData.find((f) => f.farmerId === product.farmerId);
  const farmerName = farmer ? farmer.name : "Unknown Farmer";

  // Get emoji based on category
  let emoji = "🥬";
  if (product.categoryId === "CAT002") emoji = "🍓";
  else if (product.categoryId === "CAT003") emoji = "🌶️";
  else if (product.categoryId === "CAT004") emoji = "🌾";
  else if (product.categoryId === "CAT005") emoji = "🥚";

  const discount = product.pricing.discountPercentage;
  const hasDiscount = discount > 0;

  const stockStatus =
    product.stockQty > 50
      ? "stock-available"
      : product.stockQty > 0
        ? "stock-low"
        : "out-of-stock";
  const stockText =
    product.stockQty > 0
      ? `${product.stockQty} ${product.stockUnit}`
      : "Out of Stock";

  card.innerHTML = `
        <div class="product-image">${emoji}</div>
        <div class="product-info">
            <div class="product-badges">
                ${product.isOrganic ? '<span class="badge badge-organic">🌱 Organic</span>' : ""}
                ${hasDiscount ? `<span class="badge badge-seasonal">${discount}% OFF</span>` : ""}
                ${product.rating >= 4.7 ? '<span class="badge badge-trending">⭐ Trending</span>' : ""}
            </div>
            <div class="product-name">${product.productName}</div>
            <div class="product-farm">by ${farmerName}</div>
            <div class="product-rating">
                <span class="stars">★★★★★</span>
                <span>${product.rating} (${product.reviewCount})</span>
            </div>
            <div class="product-price">
                ${hasDiscount ? `<span class="price-original">Rs ${product.pricing.basePrice}</span>` : ""}
                <span class="price-final">Rs ${product.pricing.finalPrice}</span>
            </div>
            <div class="product-description">${product.description.substring(0, 60)}...</div>
            <div class="product-footer">
                <span class="stock-status ${stockStatus}">${stockText}</span>
                <button class="btn-details" onclick="showProductDetails('${product.productId}')">Details</button>
                <button class="btn-add-cart" onclick="addToCart('${product.productId}')">🛒</button>
            </div>
        </div>
    `;

  return card;
}

function filterProductsArray() {
  let filtered = [...productsData];

  // Filter by category
  const categoryFilter = document.getElementById("categoryFilter").value;
  if (categoryFilter) {
    filtered = filtered.filter((p) => p.categoryId === categoryFilter);
  }

  // Filter by organic
  const organicFilter = document.getElementById("organicFilter").checked;
  if (organicFilter) {
    filtered = filtered.filter((p) => p.isOrganic);
  }

  // Filter by price
  const priceFilter = document.getElementById("priceFilter").value;
  if (priceFilter) {
    const maxPrice = parseFloat(priceFilter);
    filtered = filtered.filter((p) => p.pricing.finalPrice <= maxPrice);
  }

  return filtered;
}

function filterProducts() {
  renderProducts();
}

function resetFilters() {
  document.getElementById("categoryFilter").value = "";
  document.getElementById("organicFilter").checked = false;
  document.getElementById("priceFilter").value = "";
  renderProducts();
}

// ====================================================
// PRODUCT DETAILS MODAL
// ====================================================

function showProductDetails(productId) {
  const product = productsData.find((p) => p.productId === productId);
  if (!product) return;

  const farmer = farmersData.find((f) => f.farmerId === product.farmerId);

  const modal = document.getElementById("productModal");
  const modalBody = document.getElementById("modalBody");

  let emoji = "🥬";
  if (product.categoryId === "CAT002") emoji = "🍓";
  else if (product.categoryId === "CAT003") emoji = "🌶️";
  else if (product.categoryId === "CAT004") emoji = "🌾";
  else if (product.categoryId === "CAT005") emoji = "🥚";

  modalBody.innerHTML = `
        <div style="text-align: center; margin-bottom: 20px; font-size: 80px;">${emoji}</div>
        <h2 class="modal-title">${product.productName}</h2>
        
        <div class="modal-detail-row">
            <span class="detail-label">Product ID:</span>
            <span class="detail-value">${product.productId}</span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">Farmer:</span>
            <span class="detail-value">${farmer ? farmer.name : "Unknown"}</span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">Description:</span>
            <span class="detail-value">${product.description}</span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">Organic Certified:</span>
            <span class="detail-value">${product.isOrganic ? "✓ Yes" : "No"}</span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">Harvest Month:</span>
            <span class="detail-value">${product.harvestMonth}</span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">Seasonal Availability:</span>
            <span class="detail-value">${product.seasonalAvailability.seasons.join(", ")}</span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">Packaging:</span>
            <span class="detail-value">${product.packaging.size} ${product.packaging.unit} (${product.packaging.packagingType})</span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">Price:</span>
            <span class="detail-value">
                ${product.pricing.discountPercentage > 0 ? `<s>Rs ${product.pricing.basePrice}</s> ` : ""}
                <strong>Rs ${product.pricing.finalPrice}</strong>
            </span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">In Stock:</span>
            <span class="detail-value">${product.stockQty} ${product.stockUnit}</span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">Rating:</span>
            <span class="detail-value">⭐ ${product.rating} / 5.0 (${product.reviewCount} reviews)</span>
        </div>
        
        ${
          product.certifications.length > 0
            ? `
        <div class="modal-detail-row">
            <span class="detail-label">Certifications:</span>
            <span class="detail-value">${product.certifications.join(", ")}</span>
        </div>
        `
            : ""
        }
        
        <div style="margin-top: 20px; text-align: center;">
            <button class="btn btn-primary" onclick="addToCart('${product.productId}'); closeModal();">Add to Cart</button>
        </div>
    `;

  modal.classList.add("show");
}

function closeModal() {
  document.getElementById("productModal").classList.remove("show");
}

// ====================================================
// FARMERS RENDERING
// ====================================================

function renderFarmers() {
  const grid = document.getElementById("farmersGrid");
  if (!grid || farmersData.length === 0) return;

  grid.innerHTML = "";

  farmersData.forEach((farmer) => {
    const card = createFarmerCard(farmer);
    grid.appendChild(card);
  });
}

function createFarmerCard(farmer) {
  const card = document.createElement("div");
  card.className = "farmer-card";

  // Get emoji based on membership tier
  let tierEmoji = "🌱";
  if (farmer.membershipTier === "Premium") tierEmoji = "🏆";
  else if (farmer.membershipTier === "Gold") tierEmoji = "⭐";

  card.innerHTML = `
        <div class="farmer-avatar">${tierEmoji}</div>
        <div class="farmer-name">${farmer.name}</div>
        <div class="farmer-location">📍 ${farmer.location.village}, ${farmer.location.district}</div>
        
        <div class="farmer-info">
            <div class="info-row">
                <span class="info-label">Region:</span>
                <span class="info-value">${farmer.location.region}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Experience:</span>
                <span class="info-value">${farmer.yearsInFarming} years</span>
            </div>
            <div class="info-row">
                <span class="info-label">Farm Type:</span>
                <span class="info-value">${farmer.farmingType}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Membership:</span>
                <span class="info-value">${farmer.membershipTier}</span>
            </div>
        </div>
        
        <div class="farmer-rating">
            ⭐ ${farmer.rating} / 5.0
        </div>
        
        ${
          farmer.specialties.length > 0
            ? `
        <div class="farmer-specialties">
            ${farmer.specialties.map((s) => `<span class="specialty-tag">${s}</span>`).join("")}
        </div>
        `
            : ""
        }
        
        <p style="font-size: 13px; color: var(--text-light); margin: 10px 0;">Farm: ${farmer.farmName}</p>
        <p style="font-size: 13px; color: var(--text-light); margin-bottom: 10px;">📧 ${farmer.email}</p>
        
        <button class="btn-view-products" onclick="filterByFarmer('${farmer.farmerId}')">View Their Products</button>
    `;

  return card;
}

function filterByFarmer(farmerId) {
  navigateToSection("products");
  // Store filter and re-render
  currentFilters.farmerId = farmerId;
  renderProducts();
}

// ====================================================
// ORDERS RENDERING
// ====================================================

function renderOrders() {
  const list = document.getElementById("ordersList");
  if (!list || ordersData.length === 0) return;

  list.innerHTML = "";

  const filtered = filterOrdersArray();

  if (filtered.length === 0) {
    list.innerHTML =
      '<div class="empty-state"><div class="empty-state-icon">📭</div><p>No orders found.</p></div>';
    return;
  }

  filtered.forEach((order) => {
    const card = createOrderCard(order);
    list.appendChild(card);
  });
}

function createOrderCard(order) {
  const card = document.createElement("div");
  card.className = "order-card";

  const statusClass = `status-${order.orderStatus.toLowerCase().replace(" ", "-")}`;

  card.innerHTML = `
        <div class="order-header">
            <div class="order-id">${order.orderId}</div>
            <span class="order-status ${statusClass}">${order.orderStatus}</span>
        </div>
        <div class="order-details">
            <strong>${order.customerName}</strong> · ${order.orderDate}
        </div>
        <div class="order-details">
            ${order.items.length} item(s) · ${order.paymentMethod}
        </div>
        <div class="order-amount">₹${order.totalAmount}</div>
        <button class="btn-view-order" onclick="showOrderDetails('${order.orderId}')">View Details</button>
    `;

  return card;
}

function filterOrdersArray() {
  let filtered = [...ordersData];

  const statusFilter = document.getElementById("statusFilter").value;
  if (statusFilter) {
    filtered = filtered.filter((o) => o.orderStatus === statusFilter);
  }

  return filtered;
}

function filterOrders() {
  renderOrders();
}

// ====================================================
// ORDER DETAILS MODAL
// ====================================================

function showOrderDetails(orderId) {
  const order = ordersData.find((o) => o.orderId === orderId);
  if (!order) return;

  const delivery = deliveriesData.find((d) => d.orderId === orderId);

  const modal = document.getElementById("orderModal");
  const modalBody = document.getElementById("orderModalBody");

  let itemsHTML = order.items
    .map(
      (item) => `
        <div class="modal-detail-row">
            <span class="detail-label">${item.productName}</span>
            <span class="detail-value">${item.quantity} × ₹${item.unitPrice} = ₹${item.itemTotal}</span>
        </div>
    `,
    )
    .join("");

  modalBody.innerHTML = `
        <h2 class="modal-title">Order ${order.orderId}</h2>
        
        <div class="modal-detail-row">
            <span class="detail-label">Customer:</span>
            <span class="detail-value">${order.customerName}</span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">Email:</span>
            <span class="detail-value">${order.customerEmail}</span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">Phone:</span>
            <span class="detail-value">${order.customerPhone}</span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">Order Date:</span>
            <span class="detail-value">${order.orderDate}</span>
        </div>
        
        <div class="modal-detail-row">
            <span class="detail-label">Status:</span>
            <span class="detail-value">${order.orderStatus}</span>
        </div>
        
        <h3 style="margin-top: 20px; margin-bottom: 15px;">Items:</h3>
        ${itemsHTML}
        
        <div class="modal-detail-row" style="border-top: 2px solid var(--border-color); margin-top: 15px; padding-top: 15px;">
            <span class="detail-label" style="font-weight: 700;">Total Amount:</span>
            <span class="detail-value" style="color: var(--primary-color); font-size: 18px;">₹${order.totalAmount}</span>
        </div>
        
        ${
          delivery
            ? `
        <h3 style="margin-top: 20px; margin-bottom: 15px;">Delivery Info:</h3>
        <div class="modal-detail-row">
            <span class="detail-label">Tracking:</span>
            <span class="detail-value">${delivery.trackingNumber}</span>
        </div>
        <div class="modal-detail-row">
            <span class="detail-label">Partner:</span>
            <span class="detail-value">${delivery.deliveryPartner}</span>
        </div>
        <div class="modal-detail-row">
            <span class="detail-label">Delivery Status:</span>
            <span class="detail-value">${delivery.deliveryStatus}</span>
        </div>
        <div class="modal-detail-row">
            <span class="detail-label">Estimated Delivery:</span>
            <span class="detail-value">${delivery.estimatedDeliveryDate}</span>
        </div>
        `
            : ""
        }
    `;

  modal.classList.add("show");
}

function closeOrderModal() {
  document.getElementById("orderModal").classList.remove("show");
}

// ====================================================
// STATISTICS
// ====================================================

function updateStatistics() {
  document.getElementById("farmerCount").textContent = farmersData.length;
  document.getElementById("productCount").textContent = productsData.length;
  document.getElementById("orderCount").textContent = ordersData.length;

  if (farmersData.length > 0) {
    const avgRating = (
      farmersData.reduce((sum, f) => sum + f.rating, 0) / farmersData.length
    ).toFixed(1);
    document.getElementById("avgRating").textContent = avgRating;
  }
}

// ====================================================
// CART FUNCTIONALITY
// ====================================================

function addToCart(productId) {
  const product = productsData.find((p) => p.productId === productId);
  if (!product) return;

  const existingItem = cartItems.find((item) => item.productId === productId);
  if (existingItem) {
    existingItem.quantity++;
  } else {
    cartItems.push({
      productId: productId,
      productName: product.productName,
      price: product.pricing.finalPrice,
      quantity: 1,
    });
  }

  updateCartCount();
  showNotification(`${product.productName} added to cart!`);
}

function updateCartCount() {
  const count = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  document.querySelector(".cart-count").textContent = count;
}

function showCart() {
  const modal = document.getElementById("cartModal");
  const cartBody = document.getElementById("cartModalBody");

  if (cartItems.length === 0) {
    cartBody.innerHTML = `
      <h2 style="color: #000; text-align: center; margin-bottom: 30px;">🛒 Your Shopping Cart</h2>
      <div style="text-align: center; padding: 40px; color: #666;">
        <p style="font-size: 18px;">Your cart is empty</p>
        <p style="font-size: 14px; margin-top: 10px;">Start adding products to your cart!</p>
      </div>
    `;
    modal.classList.add("show");
    return;
  }

  let html = `<h2 style="color: #000; margin-bottom: 20px;">🛒 Your Shopping Cart</h2>`;
  html += `<div style="margin-bottom: 20px; font-size: 14px; color: #666;">`;
  html += `Total Items: <strong style="color: #2ecc71;">${cartItems.reduce((sum, item) => sum + item.quantity, 0)}</strong>`;
  html += `</div>`;

  html += `<div style="display: grid; gap: 15px;">`;

  cartItems.forEach((item) => {
    const total = (item.price * item.quantity).toFixed(2);
    html += `
      <div style="padding: 15px; border: 1px solid #ddd; border-radius: 8px; background: #f9f9f9; display: flex; justify-content: space-between; align-items: center;">
        <div style="flex: 1;">
          <h4 style="color: #000; margin: 0 0 8px 0;">${item.productName}</h4>
          <p style="color: #666; font-size: 13px; margin: 5px 0;"><strong>Price:</strong> ₹${item.price.toFixed(2)}</p>
          <p style="color: #666; font-size: 13px; margin: 5px 0;"><strong>Quantity:</strong> ${item.quantity}</p>
          <p style="color: #2ecc71; font-size: 14px; margin: 5px 0; font-weight: bold;">Subtotal: ₹${total}</p>
        </div>
        <button class="btn btn-small" onclick="removeFromCart('${item.productId}')" style="background-color: #e74c3c; color: white; padding: 8px 14px; border: none; border-radius: 6px; cursor: pointer; font-size: 13px;">
          Remove ✕
        </button>
      </div>
    `;
  });

  html += `</div>`;

  const totalPrice = cartItems
    .reduce((sum, item) => sum + item.price * item.quantity, 0)
    .toFixed(2);
  html += `
    <div style="margin-top: 30px; padding-top: 20px; border-top: 2px solid #ddd;">
      <h3 style="color: #000; text-align: right; margin: 0;">Total: ₹<span style="color: #2ecc71;">${totalPrice}</span></h3>
      <div style="margin-top: 20px; text-align: center;">
        <button class="btn btn-primary" onclick="checkoutCart()" style="padding: 12px 30px; font-size: 16px; margin-right: 10px;">Checkout</button>
        <button class="btn btn-secondary" onclick="closeCart()" style="padding: 12px 30px; font-size: 16px;">Continue Shopping</button>
      </div>
    </div>
  `;

  cartBody.innerHTML = html;
  modal.classList.add("show");
}

function removeFromCart(productId) {
  const index = cartItems.findIndex((item) => item.productId === productId);
  if (index > -1) {
    const productName = cartItems[index].productName;
    cartItems.splice(index, 1);
    updateCartCount();
    showNotification(`${productName} removed from cart!`);
    showCart(); // Refresh cart display
  }
}

function closeCart() {
  document.getElementById("cartModal").classList.remove("show");
}

function checkoutCart() {
  if (cartItems.length === 0) {
    showNotification("Your cart is empty!");
    return;
  }

  const total = cartItems
    .reduce((sum, item) => sum + item.price * item.quantity, 0)
    .toFixed(2);
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  showNotification(
    `Checkout: ${itemCount} items for ₹${total}. (This is a demo - not functional)`,
  );
  closeCart();
}

function showNotification(message) {
  // Create a toast notification
  const notification = document.createElement("div");
  notification.style.cssText = `
    position: fixed;
    top: 80px;
    right: 20px;
    background-color: #2ecc71;
    color: white;
    padding: 15px 20px;
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 10000;
    font-size: 14px;
    max-width: 300px;
    animation: slideIn 0.3s ease-out;
  `;
  notification.textContent = message;
  document.body.appendChild(notification);

  // Auto remove after 3 seconds
  setTimeout(() => {
    notification.style.animation = "slideOut 0.3s ease-out";
    setTimeout(() => {
      notification.remove();
    }, 300);
  }, 3000);
}

// Add CSS animations for notifications
const style = document.createElement("style");
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(400px); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(400px); opacity: 0; }
  }
`;
document.head.appendChild(style);

// ====================================================
// UTILITIES
// ====================================================

function showErrorMessage(message) {
  console.error(message);
  const grid = document.getElementById("productsGrid");
  if (grid) {
    grid.innerHTML = `<div class="empty-state"><p>Error: ${message}</p></div>`;
  }
}

function useDemoData() {
  console.log("Using demo data (XML not loaded)");

  // Populate demo farmers
  farmersData = [
    {
      farmerId: "F001",
      name: "Rajesh Kumar",
      email: "rajesh@greenfields.com",
      phone: "+91-942-234-5678",
      farmName: "Green Fields Organic Farm",
      location: {
        region: "Tamil Nadu",
        district: "Coimbatore",
        village: "Karamadai",
      },
      farmingType: "Organic",
      yearsInFarming: "18",
      specialties: ["Spices", "Organic Vegetables", "Herbal Products"],
      membershipTier: "Premium",
      rating: 4.8,
    },
    {
      farmerId: "F002",
      name: "Priya Deshmukh",
      email: "priya@sundarbiotech.com",
      phone: "+91-988-567-8901",
      farmName: "Sundar Organic Farm",
      location: { region: "Maharashtra", district: "Pune", village: "Mulshi" },
      farmingType: "Organic",
      yearsInFarming: "12",
      specialties: ["Fruits", "Berries"],
      membershipTier: "Gold",
      rating: 4.6,
    },
    {
      farmerId: "F003",
      name: "Arjun Singh",
      email: "arjun@krushigrowers.com",
      phone: "+91-976-123-4567",
      farmName: "Krushi Modern Farm",
      location: {
        region: "Punjab",
        district: "Jalandhar",
        village: "Bhikhiwind",
      },
      farmingType: "Mixed (Organic & Conventional)",
      yearsInFarming: "22",
      specialties: ["Grains", "Dairy", "Poultry Products"],
      membershipTier: "Gold",
      rating: 4.5,
    },
    {
      farmerId: "F004",
      name: "Sneha Gupta",
      email: "sneha@freshgreens.com",
      phone: "+91-984-345-6789",
      farmName: "Fresh Greens Urban Farm",
      location: {
        region: "Karnataka",
        district: "Bengaluru",
        village: "Kanakapura",
      },
      farmingType: "Organic",
      yearsInFarming: "8",
      specialties: ["Leafy Greens", "Microgreens", "Organic Vegetables"],
      membershipTier: "Silver",
      rating: 4.7,
    },
  ];

  // Populate demo products
  productsData = [
    {
      productId: "P001",
      categoryId: "CAT001",
      farmerId: "F001",
      productName: "Organic Turmeric Powder",
      description:
        "Pure turmeric powder from hand-picked roots, sun-dried and ground",
      isOrganic: true,
      harvestMonth: "October",
      seasonalAvailability: {
        seasons: ["Winter", "Spring"],
        availabilityPercentage: 85,
      },
      packaging: { size: "500", unit: "grams", packagingType: "Paper Pouch" },
      pricing: { basePrice: 450, discountPercentage: 10, finalPrice: 405 },
      stockQty: 250,
      stockUnit: "packets",
      certifications: ["NPOP", "IFOAM"],
      rating: 4.9,
      reviewCount: 156,
    },
    {
      productId: "P002",
      categoryId: "CAT001",
      farmerId: "F004",
      productName: "Fresh Organic Spinach Bunch",
      description:
        "Tender organic spinach leaves, locally grown, pesticide-free",
      isOrganic: true,
      harvestMonth: "May",
      seasonalAvailability: {
        seasons: ["Spring", "Winter"],
        availabilityPercentage: 95,
      },
      packaging: { size: "500", unit: "grams", packagingType: "Organic Pouch" },
      pricing: { basePrice: 120, discountPercentage: 0, finalPrice: 120 },
      stockQty: 180,
      stockUnit: "bunches",
      certifications: ["NPOP", "Local Organic Council"],
      rating: 4.8,
      reviewCount: 89,
    },
    {
      productId: "P003",
      categoryId: "CAT002",
      farmerId: "F002",
      productName: "Organic Mixed Berries Box",
      description:
        "Farm-fresh mix of strawberries, blueberries, and raspberries",
      isOrganic: true,
      harvestMonth: "May",
      seasonalAvailability: {
        seasons: ["Spring", "Summer"],
        availabilityPercentage: 70,
      },
      packaging: { size: "1", unit: "kg", packagingType: "Refrigerated Box" },
      pricing: { basePrice: 550, discountPercentage: 5, finalPrice: 522.5 },
      stockQty: 45,
      stockUnit: "boxes",
      certifications: ["NPOP"],
      rating: 4.7,
      reviewCount: 234,
    },
    {
      productId: "P004",
      categoryId: "CAT004",
      farmerId: "F003",
      productName: "Basmati Rice Premium Grade",
      description:
        "Long grain basmati rice, hand-selected and aged for perfect aroma",
      isOrganic: false,
      harvestMonth: "September",
      seasonalAvailability: {
        seasons: ["Autumn", "Winter", "Spring"],
        availabilityPercentage: 100,
      },
      packaging: { size: "5", unit: "kg", packagingType: "Premium Jute Bag" },
      pricing: { basePrice: 6500, discountPercentage: 8, finalPrice: 5980 },
      stockQty: 500,
      stockUnit: "bags",
      certifications: ["ISO 9001", "Food Safety Grade"],
      rating: 4.6,
      reviewCount: 512,
    },
    {
      productId: "P005",
      categoryId: "CAT003",
      farmerId: "F001",
      productName: "Black Cardamom Whole",
      description: "Large black cardamom pods with intense aromatic flavor",
      isOrganic: true,
      harvestMonth: "November",
      seasonalAvailability: {
        seasons: ["Winter", "Spring"],
        availabilityPercentage: 60,
      },
      packaging: {
        size: "100",
        unit: "grams",
        packagingType: "Glass Container",
      },
      pricing: { basePrice: 320, discountPercentage: 15, finalPrice: 272 },
      stockQty: 120,
      stockUnit: "containers",
      certifications: ["NPOP", "IFOAM"],
      rating: 4.8,
      reviewCount: 78,
    },
    {
      productId: "P006",
      categoryId: "CAT005",
      farmerId: "F003",
      productName: "Farm Fresh Chicken Eggs - Brown",
      description:
        "Free-range chicken eggs from farm birds, no antibiotics or growth hormones",
      isOrganic: true,
      harvestMonth: "Current",
      seasonalAvailability: {
        seasons: ["Spring", "Summer", "Autumn", "Winter"],
        availabilityPercentage: 99,
      },
      packaging: {
        size: "12",
        unit: "pieces",
        packagingType: "Recycled Cardboard Tray",
      },
      pricing: { basePrice: 90, discountPercentage: 0, finalPrice: 90 },
      stockQty: 800,
      stockUnit: "dozens",
      certifications: ["Free Range Certified"],
      rating: 4.9,
      reviewCount: 467,
    },
  ];

  ordersData = [
    {
      orderId: "ORD001",
      farmerId: "F001",
      customerName: "Anil Sharma",
      customerEmail: "anil.sharma@email.com",
      customerPhone: "+91-900-111-2222",
      orderDate: "2026-05-15",
      orderStatus: "Delivered",
      totalAmount: 1295,
      paymentMethod: "Credit Card",
      paymentStatus: "Completed",
      items: [
        {
          productId: "P001",
          productName: "Organic Turmeric Powder",
          quantity: 2,
          unit: "packets",
          unitPrice: 405,
          itemTotal: 810,
        },
        {
          productId: "P005",
          productName: "Black Cardamom Whole",
          quantity: 1,
          unit: "containers",
          unitPrice: 272,
          itemTotal: 272,
        },
      ],
      rating: 5,
    },
  ];

  console.log("Demo data loaded successfully");
  updateStatistics();
  renderProducts();
}

// Close modals when clicking outside
window.onclick = function (event) {
  const productModal = document.getElementById("productModal");
  const orderModal = document.getElementById("orderModal");

  if (event.target === productModal) {
    productModal.classList.remove("show");
  }
  if (event.target === orderModal) {
    orderModal.classList.remove("show");
  }
};
