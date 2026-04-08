
// Firebase App (the core Firebase SDK) - include this in your HTML or dynamically load in browser
if (typeof firebase === 'undefined') {
	const script = document.createElement('script');
	script.src = 'https://www.gstatic.com/firebasejs/12.10.0/firebase-app-compat.js';
	script.onload = () => { firebase.initializeApp(firebaseConfig); };
	document.head.appendChild(script);
} else {
	firebase.initializeApp(firebaseConfig);
}

// Your web app's Firebase configuration
const firebaseConfig = {
	apiKey: "AIzaSyAEEV3Sr2r-FqDoeG-AL5XEgDl5ti4C6EQ",
	authDomain: "sample-b3a5c.firebaseapp.com",
	projectId: "sample-b3a5c",
	storageBucket: "sample-b3a5c.appspot.com",
	messagingSenderId: "217869045555",
	appId: "1:217869045555:web:b0b34da48f060305527846"
};


// Firebase will be initialized above

const login = document.getElementById('login');
login.addEventListener('click', function (event) {
event.preventDefault();
alert(5);
});
