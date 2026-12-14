const API_URL = "/api/products";
const PAGE_SIZE = 10;
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const productList = document.getElementById("products");
const paginationElement = document.getElementById("pagination");
const statusElement = document.getElementById("status");
const prevBtn = paginationElement.querySelector("button:first-of-type");
const nextBtn = paginationElement.querySelector("button:last-of-type");
const pageInfo = paginationElement.querySelector(".page-info");
const loginView = document.getElementById("login-view");
const appView = document.getElementById("app-view");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const userName = document.getElementById("user-name");
const logoutBtn = document.getElementById("logout-btn");

let currentPage = 1;
function productTemplate(p) {
  const isFeatured = p.is_featured === 1;
  const onSale = p.sale_price !== null && p.sale_price < p.price;
  const isLowStock = p.stock_quantity <= p.min_stock_level;
  const liClasses = ["product"];
  if (isFeatured) liClasses.push("featured");
  if (isLowStock) liClasses.push("low-stock");
  let labels = "";
  if (isFeatured) {
    labels += '<span class="label label-featured">Featured</span>';
  }
  if (onSale) {
    const percent = Math.round((1 - p.sale_price / p.price) * 100);
    labels += `<span class="label label-sale">-${percent}%</span>`;
  }
  const priceHtml = onSale
    ? `<p class="price">
         <span class="sale">${money.format(p.sale_price)}</span>
         <span class="old-price">${money.format(p.price)}</span>
       </p>`
    : `<p class="price">${money.format(p.price)}</p>`;
    let stockHtml;
    if (p.stock_quantity === 0) {
      stockHtml = '<p class="stock low">Out of stock</p>';
    }
    else if (isLowStock) {
      stockHtml = `<p class="stock low">Low stock · ${p.stock_quantity} pcs</p>`
    }
    else {
      stockHtml = `<p class="stock in-stock">In stock · ${p.stock_quantity} pcs</p>`;
    }
    const weight = p.weight !== null ? `${p.weight} kg` : "-";
  return `
    <li class="${liClasses.join(' ')}">
        <div class="product-thumb"></div>
        <div class="product-info">
          <div class="product-top">
            <h2 class="product-title">${p.name}</h2>
            ${labels}
          </div>
          <p class="product-desc">${p.description}</p>
          <dl class="product-specs">
            <div><dt>SKU</dt><dd>${p.sku}</dd></div>
            <div><dt>Rating</dt><dd>${p.rating_average} / 5 (${p.rating_count})</dd></div>
            <div><dt>Weight</dt><dd>${weight}</dd></div>
          </dl>
        </div>
        <div class="product-side">
          ${priceHtml}
          ${stockHtml}
          <button type="button" class="btn btn-primary">Add to wishlist</button>
        </div>
      </li>
  `;
}
function renderProducts(pagination, shownCount) {
  statusElement.classList.remove("error");
  statusElement.textContent = `Showing ${shownCount} of ${pagination.total} products`;
  pageInfo.textContent = `${pagination.page} / ${pagination.totalPages}`;
  prevBtn.disabled = !pagination.hasPrev;
  nextBtn.disabled = !pagination.hasNext;
}

async function loadPage(page) {
  prevBtn.disabled = true;
  nextBtn.disabled = true;
  statusElement.textContent = "Loading...";
  statusElement.classList.remove("error");
  try {
    const response = await fetch(`${API_URL}?page=${page}&limit=${PAGE_SIZE}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    if (response.status === 401) {
      showLogin();
      return;
    }
    if (!response.ok) {
      throw new Error(response.status);
    }
    const { data, pagination } = await response.json();
    currentPage = pagination.page;
    productList.innerHTML = data.map(productTemplate).join("");
    renderProducts(pagination, data.length);
  } catch (error) {
    console.error(error);
    statusElement.classList.add("error");
    statusElement.textContent = "Could not load products.";
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = false;
  }
}

prevBtn.addEventListener("click", () => {
  if (currentPage > 1) loadPage(currentPage - 1);
});

nextBtn.addEventListener("click", () => {
  loadPage(currentPage + 1);
});

function showLogin() {
  localStorage.removeItem("token");
  appView.hidden = true;
  loginView.hidden = false;
}

function showApp() {
  const payload = localStorage.getItem("token").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  userName.textContent = JSON.parse(atob(payload)).login;
  loginView.hidden = true;
  appView.hidden = false;
  loadPage(1);
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginError.hidden = true;
  const response = await fetch("/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.fromEntries(new FormData(loginForm))),
  });
  if (!response.ok) {
    loginError.hidden = false;
    return;
  }
  const { token } = await response.json();
  localStorage.setItem("token", token);
  loginForm.reset();
  showApp();
});

logoutBtn.addEventListener("click", showLogin);

if (localStorage.getItem("token")) {
  showApp();
} else {
  showLogin();
}
