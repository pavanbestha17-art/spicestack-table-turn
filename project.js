
document.addEventListener("DOMContentLoaded", () => {

    const $ = id => document.getElementById(id);

    const read = key => {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch {
            return [];
        }
    };

    const save = (key, value) =>
        localStorage.setItem(key, JSON.stringify(value));

    let bookings = [];
    let orders = [];
    let currentBooking = null;
    const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
        "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[char]);
    const api = async (url, options={}) => {
        const response = await fetch(url, {
            headers: {"Content-Type":"application/json"},
            ...options
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Request failed.");
        return payload;
    };

    let cart = [];
    let selectedTime = "";
    let selectedTable = 0;
    let activeCategory = "All";

    const menu = [
        {name:"Chicken Biryani",price:220,category:"Main Course",icon:"🍗"},
        {name:"Veg Biryani",price:160,category:"Main Course",icon:"🍚"},
        {name:"Paneer Butter Masala",price:180,category:"Main Course",icon:"🍛"},
        {name:"Masala Dosa",price:80,category:"Breakfast",icon:"🥞"},
        {name:"Idli Sambar",price:50,category:"Breakfast",icon:"🍲"},
        {name:"Chicken Fried Rice",price:190,category:"Main Course",icon:"🍜"},
        {name:"Veg Noodles",price:130,category:"Main Course",icon:"🍝"},
        {name:"Ice Cream",price:70,category:"Dessert",icon:"🍨"},
        {name:"Fresh Lime Juice",price:50,category:"Drinks",icon:"🍋"},
        {name:"Gulab Jamun",price:90,category:"Dessert",icon:"🍮"},
        {name:"Chicken 65",price:180,category:"Starters",icon:"🍗"},
        {name:"Paneer Tikka",price:160,category:"Starters",icon:"🥘"}
    ];

    const tables = [
        {id:1,seats:2},
        {id:2,seats:2},
        {id:3,seats:2},
        {id:4,seats:4},
        {id:5,seats:4},
        {id:6,seats:4},
        {id:7,seats:6},
        {id:8,seats:6}
    ];

    function toast(message) {
        const box = $("toast");
        box.textContent = message;
        box.classList.add("show");

        setTimeout(() => box.classList.remove("show"), 2800);
    }

    function showView(view) {

        document.querySelectorAll(".view").forEach(section => {
            section.classList.remove("active");
        });

        $("view-" + view).classList.add("active");

        document.querySelectorAll(".nav-btn").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.view === view
            );
        });

        if(view === "tracker") displayReservation();
        if(view === "kitchen") displayKitchen();
        if(view === "analytics") displayAnalytics();

        window.scrollTo({top:0,behavior:"smooth"});
    }

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.addEventListener("click", () => {
            showView(button.dataset.view);
        });
    });


    // DATE

    const today = new Date();
    const localDate = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().split("T")[0];

    $("bookingDate").min = localDate;
    $("bookingDate").value = localDate;


    // TIME SLOTS

    const timeSlots = [
        "11:00 AM","12:00 PM","01:00 PM",
        "02:00 PM","06:00 PM","07:00 PM",
        "08:00 PM","09:00 PM"
    ];

    function renderSlots() {

        $("slots").innerHTML = "";

        selectedTime = "";
        selectedTable = 0;

        timeSlots.forEach(time => {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "slot";
            button.textContent = time;

            button.addEventListener("click", () => {

                selectedTime = time;

                document.querySelectorAll(".slot").forEach(item => {
                    item.classList.remove("selected");
                });

                button.classList.add("selected");

                renderTables();
            });

            $("slots").appendChild(button);
        });

        renderTables();
    }


    // TABLE SELECTION

    function renderTables() {

        const size = Number($("partySize").value);

        $("tableChoices").innerHTML = "";

        selectedTable = 0;

        const availableTables = tables.filter(table =>
            table.seats >= size
        );

        availableTables.forEach(table => {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "table-option";

            button.textContent =
                "Table " + table.id + " · " + table.seats + " Seats";

            button.addEventListener("click", () => {

                selectedTable = table.id;

                document.querySelectorAll(".table-option").forEach(item => {
                    item.classList.remove("selected");
                });

                button.classList.add("selected");
            });

            $("tableChoices").appendChild(button);
        });

    }

    $("partySize").addEventListener("change", renderTables);

    $("bookingDate").addEventListener("change", () => {
        selectedTime = "";
        selectedTable = 0;

        document.querySelectorAll(".slot").forEach(item => {
            item.classList.remove("selected");
        });

        renderTables();
    });


    // BOOKING FORM

    $("bookingForm").addEventListener("submit", async event => {

        event.preventDefault();

        const name = $("guestName").value.trim();
        const phone = $("guestPhone").value.trim();
        const date = $("bookingDate").value;
        const party = Number($("partySize").value);

        if(!/^[0-9]{10}$/.test(phone)) {
            toast("Enter a valid 10-digit mobile number.");
            return;
        }

        if(!date || date < localDate) {
            toast("Please select a valid date.");
            return;
        }

        if(!selectedTime) {
            toast("Please select a time slot.");
            return;
        }

        if(!selectedTable) {
            toast("Please select a table.");
            return;
        }

        const payload = {name, phone, date, party, time:selectedTime, table:selectedTable};
        try {
            const result = await api("/api/bookings", {
                method:"POST", body:JSON.stringify(payload)
            });
            const booking = result.booking;
            bookings.unshift(booking);
            currentBooking = booking;
            localStorage.setItem("currentBookingId", booking.id);
            $("menuBookingStatus").textContent = "Booking: " + booking.id;
            toast("Table reserved successfully!");
            showView("menu");
        } catch(error) {
            toast(error.message);
        }
        return;

    });


    // MENU CATEGORIES

    const categories = [
        "All","Starters","Breakfast",
        "Main Course","Dessert","Drinks"
    ];

    categories.forEach(category => {

        const button = document.createElement("button");

        button.className = "chip" +
            (category === "All" ? " active" : "");

        button.textContent = category;

        button.addEventListener("click", () => {

            activeCategory = category;

            document.querySelectorAll(".chip").forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");

            displayMenu();
        });

        $("categoryFilters").appendChild(button);
    });


    // DISPLAY MENU

    function displayMenu() {

        const search = $("menuSearch").value.toLowerCase();

        $("menuGrid").innerHTML = "";

        const filtered = menu.filter(item => {

            const matchName =
                item.name.toLowerCase().includes(search);

            const matchCategory =
                activeCategory === "All" ||
                item.category === activeCategory;

            return matchName && matchCategory;
        });

        filtered.forEach(item => {

            const card = document.createElement("div");

            card.className = "menu-card";

            const icon = document.createElement("div");
            icon.className = "food-icon";
            icon.textContent = item.icon;

            const title = document.createElement("h3");
            title.textContent = item.name;

            const category = document.createElement("p");
            category.textContent = item.category;

            const price = document.createElement("div");
            price.className = "food-price";
            price.textContent = "₹" + item.price;

            const button = document.createElement("button");
            button.className = "add-btn";
            button.textContent = "＋ Add to Cart";

            button.addEventListener("click", () => {
                cart.push({...item});
                updateCart();
                toast(item.name + " added to cart!");
            });

            card.append(icon,title,category,price,button);

            $("menuGrid").appendChild(card);
        });

        if(filtered.length === 0) {
            $("menuGrid").textContent = "No dishes found.";
        }
    }

    $("menuSearch").addEventListener("input", displayMenu);


    // CART

    function updateCart() {

        $("cartItems").innerHTML = "";

        let subtotal = 0;

        cart.forEach((item,index) => {

            subtotal += item.price;

            const row = document.createElement("div");

            const name = document.createElement("span");
            name.textContent =
                item.name + " - ₹" + item.price;

            const remove = document.createElement("button");
            remove.className = "remove-btn";
            remove.textContent = "Remove";

            remove.addEventListener("click", () => {
                cart.splice(index,1);
                updateCart();
            });

            row.append(name,remove);

            $("cartItems").appendChild(row);
        });

        if(cart.length === 0) {
            $("cartItems").innerHTML =
                '<p class="empty">Your cart is empty.</p>';
        }

        const gst = subtotal * 0.05;
        const service = subtotal * 0.05;
        const total = subtotal + gst + service;

        $("cartCount").textContent = cart.length;
        $("subtotal").textContent = "₹" + subtotal.toFixed(2);
        $("gst").textContent = "₹" + gst.toFixed(2);
        $("service").textContent = "₹" + service.toFixed(2);
        $("total").textContent = "₹" + total.toFixed(2);
    }


    // CONFIRM ORDER

    $("confirmOrder").addEventListener("click", async () => {

        const booking = currentBooking;

        if(!booking) {
            toast("Please reserve a table first.");
            showView("book");
            return;
        }

        if(cart.length === 0) {
            toast("Please add food items first.");
            return;
        }

        try {
            const result = await api("/api/orders", {
                method:"POST",
                body:JSON.stringify({bookingId:booking.id,items:cart,notes:$("orderNotes").value})
            });
            orders.unshift(result.order);
            toast("Your pre-order is confirmed!");
        } catch(error) {
            toast(error.message);
            return;
        }

        cart = [];
        $("orderNotes").value = "";

        updateCart();
        displayReservation();

        showView("tracker");
    });


    // RESERVATION DETAILS

    function displayReservation() {

        const booking = currentBooking;

        if(!booking) {
            $("reservationPass").innerHTML =
                '<p class="empty">No reservation found.</p>';
            return;
        }

        const order = orders.find(item =>
            item.bookingId === booking.id
        );

        $("reservationPass").innerHTML = `
            <h2>✦ SpiceStack TableTurn</h2>

            <div class="pass-detail">
                <span>Booking ID</span>
                <b>${escapeHTML(booking.id)}</b>
            </div>

            <div class="pass-detail">
                <span>Customer</span>
                <b>${escapeHTML(booking.name)}</b>
            </div>

            <div class="pass-detail">
                <span>Phone</span>
                <b>${escapeHTML(booking.phone)}</b>
            </div>

            <div class="pass-detail">
                <span>Date</span>
                <b>${escapeHTML(booking.date)}</b>
            </div>

            <div class="pass-detail">
                <span>Time</span>
                <b>${escapeHTML(booking.time)}</b>
            </div>

            <div class="pass-detail">
                <span>Party Size</span>
                <b>${escapeHTML(booking.party)} Guests</b>
            </div>

            <div class="pass-detail">
                <span>Table</span>
                <b>Table ${escapeHTML(booking.table)}</b>
            </div>

            <div class="pass-detail">
                <span>Reservation Status</span>
                <b class="status">${escapeHTML(booking.status)}</b>
            </div>

            <div class="pass-detail">
                <span>Food Order</span>
                <b>${order ? "Confirmed" : "Not ordered"}</b>
            </div>

            ${order ? `
                <div class="pass-detail">
                    <span>Order Total</span>
                    <b>₹${order.total.toFixed(2)}</b>
                </div>
            ` : ""}
        `;
    }


    // KITCHEN DISPLAY

    function displayKitchen() {

        $("kitchenTickets").innerHTML = "";

        if(orders.length === 0) {
            $("kitchenTickets").innerHTML =
                '<p class="empty">No kitchen orders yet.</p>';
            return;
        }

        orders.forEach((order,index) => {

            const ticket = document.createElement("div");

            ticket.className = "ticket " + (order.status || "Pending").toLowerCase() + "-card";

            const heading = document.createElement("h3");
            heading.textContent = order.id;

            const customer = document.createElement("p");
            customer.textContent = "Customer: " + order.customer;

            const table = document.createElement("p");
            table.textContent = "Table: " + order.table;

            const items = document.createElement("p");
            items.textContent =
                "Food: " + order.items.map(i => i.name).join(", ");

            const status = document.createElement("select");

            ["Pending","Cooking","Ready","Plated"].forEach(value => {

                const option = document.createElement("option");
                option.value = value;
                option.textContent = value;

                if(value === order.status) {
                    option.selected = true;
                }

                status.appendChild(option);
            });

            status.addEventListener("change", async () => {
                const previous = orders[index].status;
                try {
                    await api(`/api/orders/${encodeURIComponent(order.id)}/status`, {
                        method:"PATCH", body:JSON.stringify({status:status.value})
                    });
                    orders[index].status = status.value;
                    toast("Kitchen status updated!");
                } catch(error) {
                    status.value = previous;
                    toast(error.message);
                }
            });

            const eta = document.createElement("p");
            eta.className = "kitchen-eta";
            const prepMinutes = order.prepMinutes || Math.max(8, order.items.reduce((sum,item)=>sum + (item.name.includes("Biryani") ? 18 : 10), 0));
            const fireAt = new Date(order.fireAt || (new Date(order.targetAt || Date.now()).getTime() - prepMinutes * 60000)).getTime();
            const remaining = Math.max(0, Math.ceil((fireAt-Date.now())/60000));
            eta.textContent = remaining > 0 ? `Smart firing starts in ${remaining} min · ${prepMinutes} min prep` : `Fire now · ${prepMinutes} min prep`;
            ticket.append(heading,customer,table,items,eta,status);

            $("kitchenTickets").appendChild(ticket);
        });
    }


    // ANALYTICS

    function displayAnalytics() {

        const completed = bookings.filter(b =>
            b.status === "Confirmed"
        );

        const revenue = orders.reduce(
            (sum,order) => sum + order.total,0
        );

        const metrics = [
            ["Total Reservations",completed.length],
            ["Food Orders",orders.length],
            ["Order Revenue","₹" + revenue.toFixed(2)]
        ];

        $("analyticsCards").innerHTML = "";

        metrics.forEach(([title,value]) => {

            const card = document.createElement("div");
            card.className = "metric";

            const name = document.createElement("span");
            name.textContent = title;

            const number = document.createElement("strong");
            number.textContent = value;

            card.append(name,number);

            $("analyticsCards").appendChild(card);
        });

        const days = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

        $("analyticsBars").innerHTML = "";

        days.forEach(day => {

            const count = bookings.length;

            const item = document.createElement("div");
            item.className = "bar-item";

            const bar = document.createElement("div");
            bar.className = "bar";

            bar.style.height =
                Math.max(5,Math.min(100,count * 12)) + "%";

            const label = document.createElement("span");
            label.textContent = day;

            item.append(bar,label);

            $("analyticsBars").appendChild(item);
        });
    }


    // INITIALIZE

    async function initialize() {
        renderSlots();
        displayMenu();
        updateCart();
        try {
            const data = await api("/api/data");
            bookings = data.bookings || [];
            orders = data.orders || [];
            const savedId = localStorage.getItem("currentBookingId");
            currentBooking = bookings.find(item => item.id === savedId) || null;
            if (currentBooking) $("menuBookingStatus").textContent = "Booking: " + currentBooking.id;
            displayReservation();
        } catch(error) {
            toast("Cannot connect to server. Start the project with npm start.");
        }
        $("heroTables").textContent = tables.length;
        console.log("SpiceStack TableTurn loaded successfully!");
    }
    initialize();

});