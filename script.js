/* ==========================================
   ELECTRONICS INVENTORY Manager 
   CORE ARCHITECTURE
   Author :- Arijeet Aich 
   
========================================== */

let db = null;

const DB_NAME = "ElectronicsInventoryPro";
const DB_VERSION = 3;

/* ==========================================
   STORES
==========================================

inventory
projects
profile

========================================== */

/* ==========================================
   DATABASE
========================================== */

function initDatabase() {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = function(event) {
        db = event.target.result;

        /* Inventory */
        if (!db.objectStoreNames.contains("inventory")) {
            const inventoryStore = db.createObjectStore("inventory", {
                keyPath: "id",
                autoIncrement: true
            });
            inventoryStore.createIndex("name", "name");
        }

        /* Projects */
        if (!db.objectStoreNames.contains("projects")) {
            db.createObjectStore("projects", {
                keyPath: "id",
                autoIncrement: true
            });
        }

        /* Profile */
        if (!db.objectStoreNames.contains("profile")) {
            db.createObjectStore("profile", { keyPath: "id" });
        }
    };

    request.onsuccess = async function(event) {
        db = event.target.result;
        
        // Use async/await to ensure data is pulled sequentially on launch
        try {
            await loadProfile();
            await loadInventory();
            if (typeof loadProjects === "function") { 
                await loadProjects(); 
            }
            await updateDashboard();
        } catch (error) {
            console.error("Error loading initial data:", error);
        }
    };

    request.onerror = function() {
        showToast("Database Error");
    };
}

/* ==========================================
   GENERIC DATABASE HELPERS
========================================== */

function addRecord(
    storeName,
    data
) {

    return new Promise(
        (resolve,reject)=>{

            const tx =
            db.transaction(
                storeName,
                "readwrite"
            );

            const store =
            tx.objectStore(
                storeName
            );

            const request =
            store.add(data);

            request.onsuccess =
            ()=>resolve();

            request.onerror =
            ()=>reject();
        }
    );
}

function putRecord(
    storeName,
    data
) {

    return new Promise(
        (resolve,reject)=>{

            const tx =
            db.transaction(
                storeName,
                "readwrite"
            );

            const store =
            tx.objectStore(
                storeName
            );

            const request =
            store.put(data);

            request.onsuccess =
            ()=>resolve();

            request.onerror =
            ()=>reject();
        }
    );
}

function deleteRecord(
    storeName,
    id
) {

    return new Promise(
        (resolve,reject)=>{

            const tx =
            db.transaction(
                storeName,
                "readwrite"
            );

            const store =
            tx.objectStore(
                storeName
            );

            const request =
            store.delete(id);

            request.onsuccess =
            ()=>resolve();

            request.onerror =
            ()=>reject();
        }
    );
}

function getRecord(
    storeName,
    id
) {

    return new Promise(
        (resolve,reject)=>{

            const tx =
            db.transaction(
                storeName,
                "readonly"
            );

            const store =
            tx.objectStore(
                storeName
            );

            const request =
            store.get(id);

            request.onsuccess =
            ()=>resolve(
                request.result
            );

            request.onerror =
            ()=>reject();
        }
    );
}

function getAllRecords(
    storeName
) {

    return new Promise(
        (resolve,reject)=>{

            const tx =
            db.transaction(
                storeName,
                "readonly"
            );

            const store =
            tx.objectStore(
                storeName
            );

            const request =
            store.getAll();

            request.onsuccess =
            ()=>resolve(
                request.result
            );

            request.onerror =
            ()=>reject();
        }
    );
}

/* ==========================================
   NAVIGATION
========================================== */

const pages =
document.querySelectorAll(
    ".page"
);

const navButtons =
document.querySelectorAll(
    ".nav-btn"
);

navButtons.forEach(btn=>{

    btn.addEventListener(
        "click",
        ()=>{

            navButtons.forEach(
                b=>b.classList.remove(
                    "active"
                )
            );

            pages.forEach(
                p=>p.classList.remove(
                    "active"
                )
            );

            btn.classList.add(
                "active"
            );

            document
            .getElementById(
                btn.dataset.page
            )
            .classList.add(
                "active"
            );
        }
    );
});

/* ==========================================
   TOAST
========================================== */

const toast =
document.getElementById(
    "toast"
);

function showToast(
    message
) {

    toast.textContent =
    message;

    toast.classList.add(
        "show"
    );

    setTimeout(()=>{

        toast.classList.remove(
            "show"
        );

    },2500);
}

/* ==========================================
   CONFIRM MODAL
========================================== */

const modal =
document.getElementById(
    "modal"
);

const modalText =
document.getElementById(
    "modalText"
);

const confirmBtn =
document.getElementById(
    "confirmBtn"
);

const cancelBtn =
document.getElementById(
    "cancelBtn"
);

let confirmActionCallback =
null;

function confirmDialog(
    text,
    callback
) {

    modalText.textContent =
    text;

    confirmActionCallback =
    callback;

    modal.classList.add(
        "show"
    );
}

confirmBtn.addEventListener(
    "click",
    ()=>{

        if(
            confirmActionCallback
        ) {

            confirmActionCallback();
        }

        modal.classList.remove(
            "show"
        );
    }
);

cancelBtn.addEventListener(
    "click",
    ()=>{

        modal.classList.remove(
            "show"
        );
    }
);

/* ==========================================
   IMAGE TO BASE64
========================================== */

function fileToBase64(
    file
) {

    return new Promise(
        (resolve)=>{

            const reader =
            new FileReader();

            reader.onload =
            e=>resolve(
                e.target.result
            );

            reader.readAsDataURL(
                file
            );
        }
    );
}

/* ==========================================
   MULTIPLE FILES
========================================== */

async function filesToArray(
    fileList
) {

    const result = [];

    for(
        let file of fileList
    ) {

        const base64 =
        await fileToBase64(
            file
        );

        result.push({

            name:file.name,

            size:file.size,

            type:file.type,

            data:base64
        });
    }

    return result;
}

/* ==========================================
   IMAGE COMPRESSION
========================================== */

function compressImage(
    file
) {

    return new Promise(
        (resolve)=>{

            const reader =
            new FileReader();

            reader.onload =
            function(e){

                const img =
                new Image();

                img.onload =
                function(){

                    const canvas =
                    document.createElement(
                        "canvas"
                    );

                    const MAX =
                    1000;

                    let width =
                    img.width;

                    let height =
                    img.height;

                    if(
                        width > height
                    ){

                        if(
                            width > MAX
                        ){

                            height *=
                            MAX/width;

                            width =
                            MAX;
                        }

                    } else {

                        if(
                            height > MAX
                        ){

                            width *=
                            MAX/height;

                            height =
                            MAX;
                        }
                    }

                    canvas.width =
                    width;

                    canvas.height =
                    height;

                    const ctx =
                    canvas.getContext(
                        "2d"
                    );

                    ctx.drawImage(
                        img,
                        0,
                        0,
                        width,
                        height
                    );

                    resolve(
                        canvas.toDataURL(
                            "image/jpeg",
                            0.75
                        )
                    );
                };

                img.src =
                e.target.result;
            };

            reader.readAsDataURL(
                file
            );
        }
    );
}

/* ==========================================
   APP START
========================================== */

document.addEventListener(
    "DOMContentLoaded",
    ()=>{

        initDatabase();
    }
);

//Part-1 Phase 3 complete here and start Part-2//
/* ==========================================
   INVENTORY MODULE
========================================== */

const itemForm =
document.getElementById(
    "itemForm"
);

const inventoryList =
document.getElementById(
    "inventoryList"
);

const inventorySearch =
document.getElementById(
    "inventorySearch"
);

/* ==========================================
   STATUS BADGE
========================================== */

function getStockStatus(
    qty,
    minStock
){

    if(
        qty <= minStock
    ){

        return `
        <span class="badge low">
        Low
        </span>
        `;
    }

    if(
        qty <= (minStock * 3)
    ){

        return `
        <span class="badge medium">
        Medium
        </span>
        `;
    }

    return `
    <span class="badge high">
    High
    </span>
    `;
}

/* ==========================================
   SAVE COMPONENT
========================================== */

itemForm.addEventListener(
    "submit",
    async function(e){

        e.preventDefault();

        const id =
        document.getElementById(
            "itemId"
        ).value;

        const file =
        document.getElementById(
            "itemImageFile"
        ).files[0];

        let image = "";

        if(file){

            image =
            await compressImage(
                file
            );
        }

        const item = {

            name:
            document.getElementById(
                "itemName"
            ).value.trim(),

            category:
            document.getElementById(
                "itemCategory"
            ).value.trim(),

            quantity:
            Number(
                document.getElementById(
                    "itemQty"
                ).value
            ),

            price:
            Number(
                document.getElementById(
                    "itemPrice"
                ).value || 0
            ),

            minStock:
            Number(
                document.getElementById(
                    "itemMinStock"
                ).value || 5
            ),

            location:
            document.getElementById(
                "itemLocation"
            ).value.trim(),

            notes:
            document.getElementById(
                "itemNotes"
            ).value.trim(),

            imageUrl:
            document.getElementById(
                "itemImageUrl"
            ).value.trim(),

            image,

            createdAt:
            new Date()
            .toLocaleString(),

            history:[]
        };

        if(
            item.quantity < 0
        ){

            showToast(
                "Invalid Quantity"
            );

            return;
        }

        if(id){

            const existing =
            await getRecord(
                "inventory",
                Number(id)
            );

            item.id =
            Number(id);

            item.history =
            existing.history || [];

            if(
                !item.image
            ){

                item.image =
                existing.image;
            }

            await putRecord(
                "inventory",
                item
            );

            showToast(
                "Updated"
            );

        }else{

            item.history.push({

                type:"Created",

                qty:item.quantity,

                date:
                new Date()
                .toLocaleString()
            });

            await addRecord(
                "inventory",
                item
            );

            showToast(
                "Saved"
            );
        }

        itemForm.reset();

        loadInventory();

        updateDashboard();
    }
);

/* ==========================================
   LOAD INVENTORY
========================================== */

async function loadInventory(){

    const items =
    await getAllRecords(
        "inventory"
    );

    renderInventory(
        items
    );
}

/* ==========================================
   RENDER INVENTORY
========================================== */

function renderInventory(
    items
){

    if(
        !items.length
    ){

        inventoryList.innerHTML =
        `
        <div class="empty-state">
        No Components Added
        </div>
        `;

        return;
    }

    inventoryList.innerHTML = "";

    items.forEach(item=>{

        const card =
        document.createElement(
            "div"
        );

        card.className =
        "item-card";

        let imageHTML = "";

        if(
            item.imageUrl
        ){

            imageHTML =
            `
            <img
            class="item-image"
            src="${item.imageUrl}">
            `;
        }

        else if(
            item.image
        ){

            imageHTML =
            `
            <img
            class="item-image"
            src="${item.image}">
            `;
        }

        const historyHTML =
        (item.history || [])
        .slice(-5)
        .reverse()
        .map(h=>`

            <div>

                ${h.type}

                :

                ${h.qty}

                <br>

                <small>
                ${h.date}
                </small>

            </div>

        `)
        .join("");

        card.innerHTML = `

        ${imageHTML}

        <h3>
        ${item.name}
        </h3>

        <p>
        Category:
        ${item.category}
        </p>

        <p>
        Quantity:
        ${item.quantity}
        </p>

        <p>
        Unit Price:
        ₹${item.price}
        </p>

        <p>
        Min Stock:
        ${item.minStock}
        </p>

        <p>
        Location:
        ${item.location}
        </p>

        <p>
        ${item.notes}
        </p>

        ${getStockStatus(
            item.quantity,
            item.minStock
        )}

        <div class="history">

            ${historyHTML}

        </div>

        <div class="actions">

            <button
            class="plus-btn"
            onclick="
            stockIn(
            ${item.id}
            )">
            + Stock
            </button>

            <button
            class="minus-btn"
            onclick="
            stockOut(
            ${item.id}
            )">
            - Stock
            </button>

            <button
            class="edit-btn"
            onclick="
            editItem(
            ${item.id}
            )">
            Edit
            </button>

            <button
            class="delete-btn"
            onclick="
            removeItem(
            ${item.id}
            )">
            Delete
            </button>

        </div>

        `;

        inventoryList.appendChild(
            card
        );
    });
}

/* ==========================================
   EDIT
========================================== */

async function editItem(
    id
){

    const item =
    await getRecord(
        "inventory",
        id
    );

    document.getElementById(
        "itemId"
    ).value = item.id;

    document.getElementById(
        "itemName"
    ).value = item.name;

    document.getElementById(
        "itemCategory"
    ).value = item.category;

    document.getElementById(
        "itemQty"
    ).value = item.quantity;

    document.getElementById(
        "itemPrice"
    ).value = item.price;

    document.getElementById(
        "itemMinStock"
    ).value = item.minStock;

    document.getElementById(
        "itemLocation"
    ).value = item.location;

    document.getElementById(
        "itemNotes"
    ).value = item.notes;

    document.getElementById(
        "itemImageUrl"
    ).value = item.imageUrl;

    window.scrollTo({
        top:0,
        behavior:"smooth"
    });

    showToast(
        "Editing"
    );
}

/* ==========================================
   DELETE
========================================== */

function removeItem(
    id
){

    confirmDialog(

        "Delete component?",

        async ()=>{

            await deleteRecord(
                "inventory",
                id
            );

            loadInventory();

            updateDashboard();

            showToast(
                "Deleted"
            );
        }
    );
}

/* ==========================================
   STOCK IN
========================================== */

async function stockIn(
    id
){

    const qty =
    Number(
        prompt(
        "Quantity to add"
        )
    );

    if(
        !qty ||
        qty <= 0
    ) return;

    const item =
    await getRecord(
        "inventory",
        id
    );

    item.quantity += qty;

    item.history.push({

        type:"Stock In",

        qty,

        date:
        new Date()
        .toLocaleString()
    });

    await putRecord(
        "inventory",
        item
    );

    loadInventory();

    updateDashboard();

    showToast(
        "Stock Added"
    );
}

/* ==========================================
   STOCK OUT
========================================== */

async function stockOut(
    id
){

    const qty =
    Number(
        prompt(
        "Quantity to remove"
        )
    );

    if(
        !qty ||
        qty <= 0
    ) return;

    const item =
    await getRecord(
        "inventory",
        id
    );

    if(
        qty >
        item.quantity
    ){

        showToast(
            "Not Enough Stock"
        );

        return;
    }

    item.quantity -= qty;

    item.history.push({

        type:"Stock Out",

        qty,

        date:
        new Date()
        .toLocaleString()
    });

    await putRecord(
        "inventory",
        item
    );

    loadInventory();

    updateDashboard();

    showToast(
        "Stock Removed"
    );
}

/* ==========================================
   SEARCH
========================================== */

inventorySearch.addEventListener(
    "input",
    async ()=>{

        const keyword =
        inventorySearch.value
        .toLowerCase();

        const items =
        await getAllRecords(
            "inventory"
        );

        const filtered =
        items.filter(item=>

            item.name
            .toLowerCase()
            .includes(keyword)

            ||

            item.category
            .toLowerCase()
            .includes(keyword)
        );

        renderInventory(
            filtered
        );
    }
);

//  Part 2 phase 4 Ending//
/* ==========================================
   PROFILE MODULE
========================================== */

const profileName =
document.getElementById(
    "profileName"
);

const profileNameInput =
document.getElementById(
    "profileNameInput"
);

const profileImage =
document.getElementById(
    "profileImage"
);

const profileImageInput =
document.getElementById(
    "profileImageInput"
);

const saveProfileBtn =
document.getElementById(
    "saveProfileBtn"
);

saveProfileBtn.addEventListener(
    "click",
    async ()=>{

        let image = "";

        if(
            profileImageInput.files[0]
        ){

            image =
            await compressImage(
                profileImageInput.files[0]
            );
        }

        const oldProfile =
        await getRecord(
            "profile",
            1
        );

        const profile = {

            id:1,

            name:
            profileNameInput.value.trim()
            || "Your Name",

            image:
            image ||
            oldProfile?.image ||
            ""
        };

        await putRecord(
            "profile",
            profile
        );

        loadProfile();

        showToast(
            "Profile Saved"
        );
    }
);

async function loadProfile(){

    const profile =
    await getRecord(
        "profile",
        1
    );

    if(
        !profile
    ) return;

    profileName.textContent =
    profile.name;

    profileNameInput.value =
    profile.name;

    if(
        profile.image
    ){

        profileImage.src =
        profile.image;
    }
}

/* ==========================================
   DASHBOARD
========================================== */

const totalItemsEl =
document.getElementById(
    "totalItems"
);

const totalQtyEl =
document.getElementById(
    "totalQty"
);

const totalValueEl =
document.getElementById(
    "totalValue"
);

const lowStockEl =
document.getElementById(
    "lowStock"
);

const recentActivity =
document.getElementById(
    "recentActivity"
);

async function updateDashboard(){

    const items =
    await getAllRecords(
        "inventory"
    );

    let totalQty = 0;

    let totalValue = 0;

    let lowStock = 0;

    const activities = [];

    items.forEach(item=>{

        totalQty +=
        item.quantity;

        totalValue +=
        item.quantity *
        item.price;

        if(
            item.quantity <=
            item.minStock
        ){

            lowStock++;
        }

        if(
            item.history
        ){

            item.history.forEach(
                h=>{

                    activities.push({

                        item:
                        item.name,

                        type:
                        h.type,

                        qty:
                        h.qty,

                        date:
                        h.date
                    });
                }
            );
        }
    });

    totalItemsEl.textContent =
    items.length;

    totalQtyEl.textContent =
    totalQty;

    totalValueEl.textContent =
    "₹" +
    totalValue.toFixed(2);

    lowStockEl.textContent =
    lowStock;

    activities.sort(
        (a,b)=>

        new Date(
            b.date
        )

        -

        new Date(
            a.date
        )
    );

    recentActivity.innerHTML =
    "";

    activities
    .slice(0,10)
    .forEach(a=>{

        recentActivity.innerHTML +=

        `
        <div
        class="activity-item">

        <strong>
        ${a.item}
        </strong>

        <br>

        ${a.type}

        (${a.qty})

        <br>

        <small>
        ${a.date}
        </small>

        </div>
        `;
    });

    if(
        activities.length === 0
    ){

        recentActivity.innerHTML =

        `
        <div
        class="empty-state">

        No Activity Yet

        </div>
        `;
    }
}

/* ==========================================
   EXPORT BACKUP
========================================== */

const exportBtn =
document.getElementById(
    "exportBtn"
);

exportBtn.addEventListener(
    "click",
    async ()=>{

        const inventory =
        await getAllRecords(
            "inventory"
        );

        const projects =
        await getAllRecords(
            "projects"
        );

        const profile =
        await getRecord(
            "profile",
            1
        );

        const backup = {

            inventory,

            projects,

            profile,

            exportedAt:
            new Date()
            .toISOString()
        };

        const blob =
        new Blob(

            [
                JSON.stringify(
                    backup,
                    null,
                    2
                )
            ],

            {
                type:
                "application/json"
            }
        );

        const url =
        URL.createObjectURL(
            blob
        );

        const a =
        document.createElement(
            "a"
        );

        a.href = url;

        a.download =
        "inventory-backup.json";

        a.click();

        URL.revokeObjectURL(
            url
        );

        showToast(
            "Backup Exported"
        );
    }
);

/* ==========================================
   IMPORT BACKUP
========================================== */

const importFile =
document.getElementById(
    "importFile"
);

importFile.addEventListener(
    "change",
    async ()=>{

        const file =
        importFile.files[0];

        if(
            !file
        ) return;

        const text =
        await file.text();

        const backup =
        JSON.parse(
            text
        );

        confirmDialog(

            "Import Backup?",

            async ()=>{

                const tx =
                db.transaction(

                    [
                        "inventory",
                        "projects",
                        "profile"
                    ],

                    "readwrite"
                );

                await clearStore(
                    "inventory"
                );

                await clearStore(
                    "projects"
                );

                await clearStore(
                    "profile"
                );

                for(
                    const item
                    of
                    backup.inventory
                ){

                    await putRecord(
                        "inventory",
                        item
                    );
                }

                for(
                    const project
                    of
                    backup.projects
                ){

                    await putRecord(
                        "projects",
                        project
                    );
                }

                if(
                    backup.profile
                ){

                    await putRecord(
                        "profile",
                        backup.profile
                    );
                }

                loadProfile();

                loadInventory();

                loadProjects();

                updateDashboard();

                showToast(
                    "Backup Imported"
                );
            }
        );
    }
);

/* ==========================================
   CLEAR STORE
========================================== */

function clearStore(
    storeName
){

    return new Promise(
        (resolve,reject)=>{

            const tx =
            db.transaction(
                storeName,
                "readwrite"
            );

            const store =
            tx.objectStore(
                storeName
            );

            const request =
            store.clear();

            request.onsuccess =
            ()=>resolve();

            request.onerror =
            ()=>reject();
        }
    );
}

/* ==========================================
   RESET DATABASE
========================================== */

const resetBtn =
document.getElementById(
    "resetBtn"
);

resetBtn.addEventListener(
    "click",
    ()=>{

        confirmDialog(

            "Delete ALL Data?",

            async ()=>{

                await clearStore(
                    "inventory"
                );

                await clearStore(
                    "projects"
                );

                await clearStore(
                    "profile"
                );

                loadInventory();

                loadProjects();

                updateDashboard();

                profileName.textContent =
                "Your Name";

                profileNameInput.value =
                "";

                profileImage.src =
                "";

                showToast(
                    "Database Reset"
                );
            }
        );
    }
);

/* ==========================================
   AUTO REFRESH
========================================== */

async function refreshEverything(){

    await loadInventory();

    await loadProjects();

   await updateDashboard();

    await loadProfile();

   
}