var STORAGE_KEY = "contacthub_contacts";
var editId = null;
var tempPhoto = "";

var nameRegex = /^[A-Za-z\u0600-\u06FF\s]{2,50}$/;
var phoneRegex = /^(\+20|0020|0)?1[0125][0-9]{8}$/;
var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function loadContacts() {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) { return []; }
    return JSON.parse(raw);
}

function saveContacts(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function updateStats(list) {
    var favCount = 0;
    var emgCount = 0;

    for (var i = 0; i < list.length; i++) {
        if (list[i].favorite) {
             favCount++;
             }
        if (list[i].emergency) {
             emgCount++; 
            }
    }

    document.getElementById("statTotal").innerText = list.length;
    document.getElementById("statFav").innerText = favCount;
    document.getElementById("statEmg").innerText = emgCount;
    document.getElementById("sectionSub").innerText = "Manage and organize your " + list.length + " contacts";
}

function photoOrFallback(contact) {
    if (contact.photo) {
         return contact.photo; 
        }
    return "https://ui-avatars.com/api/?background=6D28D9&color=fff&name=" + encodeURIComponent(contact.name);
}

function getInitials(name) {
    var parts = name.trim().split(" ");
    var initials = "";
    for (var i = 0; i < parts.length && i < 2; i++) {
        if (parts[i].length > 0) {
            initials += parts[i].charAt(0).toUpperCase();
        }
    }
    return initials;
}

function renderContacts() {
    var list = loadContacts();
    updateStats(list);
    renderSidebars(list);

    var search = document.getElementById("searchInput").value.trim().toLowerCase();
    var container = document.getElementById("contactList");
    container.innerHTML = "";

    var filtered = [];
    for (var i = 0; i < list.length; i++) {
        var c = list[i];

        if (search !== "") {
            var nameMatch = c.name.toLowerCase().indexOf(search) !== -1;
            var phoneMatch = c.phone.toLowerCase().indexOf(search) !== -1;
            var emailMatch = (c.email || "").toLowerCase().indexOf(search) !== -1;

            if (!nameMatch && !phoneMatch && !emailMatch) {
                continue;
            }
        }

        filtered.push(c);
    }

    if (filtered.length === 0) {
        container.innerHTML =
            '<div class="empty-state">' +
            '<div class="empty-icon"><i class="bi bi-person-vcard"></i></div>' +
            '<div class="empty-title">No contacts found</div>' +
            '<div class="empty-sub">Click "Add Contact" to get started</div>' +
            '</div>';
        return;
    }

    for (var j = 0; j < filtered.length; j++) {
        var contact = filtered[j];
        var card = document.createElement("div");
        card.className = "contact-card";

        var badgesHtml = "";
        if (contact.favorite) { badgesHtml += '<div class="avatar-badge badge-fav"><i class="bi bi-star-fill"></i></div>'; }
        if (contact.emergency) { badgesHtml += '<div class="avatar-badge badge-emg"><i class="bi bi-heart-fill"></i></div>'; }

        var tagsHtml = "";
        if (contact.favorite) { tagsHtml += '<span class="tag-pill tag-fav"><i class="bi bi-star-fill"></i> Favorite</span>'; }
        if (contact.emergency) { tagsHtml += '<span class="tag-pill tag-emg"><i class="bi bi-heart-fill"></i> Emergency</span>'; }
        if (contact.group) { tagsHtml += '<span class="tag-pill tag-group">' + contact.group + '</span>'; }

        var photoHtml = contact.photo
            ? '<img class="contact-photo" src="' + contact.photo + '" style="width:56px;height:56px;border-radius:14px;object-fit:cover;">'
            : '<div class="avatar-square">' + getInitials(contact.name) + '</div>';

        var favIcon = contact.favorite ? "bi-star-fill" : "bi-star";
        var emgIcon = contact.emergency ? "bi-heart-fill" : "bi-heart";

        card.innerHTML =
            '<div class="contact-card-top">' +
            '<div class="avatar-square-wrap">' +
            photoHtml +
            badgesHtml +
            '</div>' +
            '<div class="flex-grow-1">' +
            '<div class="contact-name">' + contact.name + '</div>' +
            '<div class="contact-info-row mb-0"><span class="info-icon icon-phone"><i class="bi bi-telephone-fill"></i></span> ' + contact.phone + '</div>' +
            '</div>' +
            '</div>' +
            (contact.email ? '<div class="contact-info-row"><span class="info-icon icon-email"><i class="bi bi-envelope-fill"></i></span> ' + contact.email + '</div>' : '') +
            (contact.address ? '<div class="contact-info-row"><span class="info-icon icon-address"><i class="bi bi-geo-alt-fill"></i></span> ' + contact.address + '</div>' : '') +
            (tagsHtml ? '<div class="tags-row">' + tagsHtml + '</div>' : '') +
            '<div class="contact-card-actions">' +
            '<div class="quick-actions">' +
            '<a class="qa-call" href="tel:' + contact.phone + '"><i class="bi bi-telephone-fill"></i></a>' +
            (contact.email ? '<a class="qa-email" href="mailto:' + contact.email + '"><i class="bi bi-envelope-fill"></i></a>' : '') +
            '</div>' +
            '<div class="card-actions">' +
            '<div class="toggle-group">' +
            '<button class="btn-toggle-fav' + (contact.favorite ? ' active' : '') + '" onclick="toggleFavorite(\'' + contact.id + '\')"><i class="bi ' + favIcon + '"></i></button>' +
            '<button class="btn-toggle-emg' + (contact.emergency ? ' active' : '') + '" onclick="toggleEmergency(\'' + contact.id + '\')"><i class="bi ' + emgIcon + '"></i></button>' +
            '</div>' +
            '<div class="edit-group">' +
            '<button class="btn-edit" onclick="openEditMode(\'' + contact.id + '\')"><i class="bi bi-pencil"></i></button>' +
            '<button class="btn-delete" onclick="deleteContact(\'' + contact.id + '\')"><i class="bi bi-trash"></i></button>' +
            '</div>' +
            '</div>' +
            '</div>';

        container.appendChild(card);
    }
}

function toggleFavorite(id) {
    var list = loadContacts();
    for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) {
            list[i].favorite = !list[i].favorite;
            break;
        }
    }
    saveContacts(list);
    renderContacts();
}

function toggleEmergency(id) {
    var list = loadContacts();
    for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) {
            list[i].emergency = !list[i].emergency;
            break;
        }
    }
    saveContacts(list);
    renderContacts();
}

function renderSidebars(list) {
    var favList = [];
    var emgList = [];

    for (var i = 0; i < list.length; i++) {
        if (list[i].favorite) { favList.push(list[i]); }
        if (list[i].emergency) { emgList.push(list[i]); }
    }

    var favBox = document.getElementById("favSidebar");
    var emgBox = document.getElementById("emgSidebar");

    if (favList.length === 0) {
        favBox.innerHTML = '<div class="side-empty">No favorites yet</div>';
    } else {
        var favContent = "";
        for (var k = 0; k < favList.length; k++) {
            favContent += sideRow(favList[k], "call");
        }
        favBox.innerHTML = favContent;
    }

    if (emgList.length === 0) {
        emgBox.innerHTML = '<div class="side-empty">No emergency contacts</div>';
    } else {
        var emgContent = "";
        for (var b = 0; b < emgList.length; b++) {
            emgContent += sideRow(emgList[b], "emg");
        }
        emgBox.innerHTML = emgContent;
    }
}

function sideRow(contact, actionType) {
    var actionHtml;
    if (actionType === "call") {
        actionHtml = '<a class="side-action-btn act-call" href="tel:' + contact.phone + '"><i class="bi bi-telephone-fill"></i></a>';
    } else {
        actionHtml = '<a class="side-action-btn act-emg" href="tel:' + contact.phone + '"><i class="bi bi-telephone-fill"></i></a>';
    }

    return '<div class="side-contact-row">' +
        '<div class="side-avatar-square">' + getInitials(contact.name) + '</div>' +
        '<div>' +
        '<div class="name">' + contact.name + '</div>' +
        '<div class="phone">' + contact.phone + '</div>' +
        '</div>' +
        actionHtml +
        '</div>';
}

function openAddMode() {
    editId = null;
    tempPhoto = "";
    document.getElementById("modalTitle").innerText = "Add New Contact";
    document.getElementById("contactForm").reset();
    clearValidation();
    document.getElementById("photoPreview").style.display = "none";
    document.getElementById("photoIcon").style.display = "inline-block";
}

function openEditMode(id) {
    var list = loadContacts();
    var contact = null;
    for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) { contact = list[i]; break; }
    }
    if (!contact) { return; }

    editId = id;
    tempPhoto = contact.photo || "";

    document.getElementById("modalTitle").innerText = "Edit Contact";
    document.getElementById("nameInput").value = contact.name;
    document.getElementById("phoneInput").value = contact.phone;
    document.getElementById("emailInput").value = contact.email || "";
    document.getElementById("addressInput").value = contact.address || "";
    document.getElementById("groupInput").value = contact.group || "";
    document.getElementById("notesInput").value = contact.notes || "";
    document.getElementById("favInput").checked = !!contact.favorite;
    document.getElementById("emgInput").checked = !!contact.emergency;

    clearValidation();

    if (contact.photo) {
        document.getElementById("photoPreview").src = contact.photo;
        document.getElementById("photoPreview").style.display = "block";
        document.getElementById("photoIcon").style.display = "none";
    } else {
        document.getElementById("photoPreview").style.display = "none";
        document.getElementById("photoIcon").style.display = "inline-block";
    }

    var modal = new bootstrap.Modal(document.getElementById("contactModal"));
    modal.show();
}

function handlePhoto(event) {
    var file = event.target.files[0];
    if (!file) { return; }
    var reader = new FileReader();
    reader.onload = function (e) {
        tempPhoto = e.target.result;
        document.getElementById("photoPreview").src = tempPhoto;
        document.getElementById("photoPreview").style.display = "block";
        document.getElementById("photoIcon").style.display = "none";
    };
    reader.readAsDataURL(file);
}

function clearValidation() {
    var inputs = ["nameInput", "phoneInput", "emailInput"];
    for (var i = 0; i < inputs.length; i++) {
        document.getElementById(inputs[i]).classList.remove("is-invalid");
    }
}

function validateForm() {
    var valid = true;

    var name = document.getElementById("nameInput").value.trim();
    var phone = document.getElementById("phoneInput").value.trim();
    var email = document.getElementById("emailInput").value.trim();

    var nameField = document.getElementById("nameInput");
    var phoneField = document.getElementById("phoneInput");
    var emailField = document.getElementById("emailInput");

   
    if (name === "" && phone === "") {
        Swal.fire({
            icon: "error",
            title: "Missing Data",
            text: "Please enter at least the full name and phone number."
        });
        return false;
    }

    if (name === "") {
        nameField.classList.remove("is-invalid");
        Swal.fire({
            icon: "error",
            title: "Missing Name",
            text: "Please enter a name for the contact!"
        });
        return false;
    }

    if (phone === "") {
        phoneField.classList.remove("is-invalid");
        Swal.fire({
            icon: "error",
            title: "Missing Phone",
            text: "Please enter a phone number!"
        });
        return false;
    }

    if (!nameRegex.test(name)) {
        nameField.classList.add("is-invalid");
        valid = false;
    } else {
        nameField.classList.remove("is-invalid");
    }

    if (!phoneRegex.test(phone)) {
        phoneField.classList.add("is-invalid");
        valid = false;
    } else {
        phoneField.classList.remove("is-invalid");
    }

    if (email !== "" && !emailRegex.test(email)) {
        emailField.classList.add("is-invalid");
        valid = false;
    } else {
        emailField.classList.remove("is-invalid");
    }

    if (valid) {
        var list = loadContacts();
        for (var i = 0; i < list.length; i++) {
            if (list[i].phone === phone && list[i].id !== editId) {
                phoneField.classList.add("is-invalid");
                valid = false;
                Swal.fire({
                    icon: "error",
                    title: "Duplicate Phone Number",
                    text: "A contact with this phone number already exists: " + list[i].name
                });
                break;
            }
        }
    }

    return valid;
}

function saveContact() {
    if (!validateForm()) { return; }

    var list = loadContacts();
    var isUpdate = editId ? true : false;

    var contactData = {
        name: document.getElementById("nameInput").value.trim(),
        phone: document.getElementById("phoneInput").value.trim(),
        email: document.getElementById("emailInput").value.trim(),
        address: document.getElementById("addressInput").value.trim(),
        group: document.getElementById("groupInput").value,
        notes: document.getElementById("notesInput").value.trim(),
        favorite: document.getElementById("favInput").checked,
        emergency: document.getElementById("emgInput").checked,
        photo: tempPhoto
    };

    if (editId) {
        for (var i = 0; i < list.length; i++) {
            if (list[i].id === editId) {
                contactData.id = editId;
                list[i] = contactData;
                break;
            }
        }
    } else {
        contactData.id = "c_" + new Date().getTime();
        list.push(contactData);
    }

    saveContacts(list);
    renderContacts();

    var modalEl = document.getElementById("contactModal");
    var modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) { modal.hide(); }

    if (isUpdate) {
        Swal.fire({
            icon: "success",
            title: "Updated!",
            text: "Contact has been updated successfully.",
            timer: 1500,
            showConfirmButton: false
        });
    } else {
        Swal.fire({
            icon: "success",
            title: "Saved!",
            text: "Contact has been added successfully.",
            timer: 1500,
            showConfirmButton: false
        });
    }
}

function deleteContact(id) {
    var list = loadContacts();
    var target = null;
    for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) { target = list[i]; break; }
    }
    if (!target) { return; }

    Swal.fire({
        title: "Delete Contact?",
        text: "Are you sure you want to delete " + target.name + "? This action cannot be undone.",
        icon: "warning",
        showCancelButton: true,
        cancelButtonColor: "#6b7280",
        confirmButtonColor: "#dc2626",
        confirmButtonText: "Yes, delete it!"
    }).then(function (result) {
        if (result.isConfirmed) {
            var newList = [];
            for (var j = 0; j < list.length; j++) {
                if (list[j].id !== id) { newList.push(list[j]); }
            }
            saveContacts(newList);
            renderContacts();
            Swal.fire({
                icon: "success",
                title: "Deleted!",
                text: "Contact has been deleted.",
                timer: 1200,
                showConfirmButton: false
            });
        }
    });
}


renderContacts();