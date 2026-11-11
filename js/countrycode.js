const countries = [
    {name: "China", code: "CN", dial_code: "+86"},
    {name: "Hong Kong", code: "HK", dial_code: "+852"},
    {name: "Taiwan", code: "TW", dial_code: "+886"},
    {name: "Macau", code: "MO", dial_code: "+853"},
    {name: "Malaysia", code: "MY", dial_code: "+60"},
    {name: "Singapore", code: "SG", dial_code: "+65"},
    {name: "United States", code: "US", dial_code: "+1"},
    {name: "Canada", code: "CA", dial_code: "+1"},
    {name: "United Kingdom", code: "GB", dial_code: "+44"},
    {name: "Australia", code: "AU", dial_code: "+61"},
    {name: "New Zealand", code: "NZ", dial_code: "+64"},
    {name: "Japan", code: "JP", dial_code: "+81"},
    {name: "South Korea", code: "KR", dial_code: "+82"},
    {name: "Thailand", code: "TH", dial_code: "+66"},
    {name: "Vietnam", code: "VN", dial_code: "+84"},
    {name: "Indonesia", code: "ID", dial_code: "+62"},
    {name: "Philippines", code: "PH", dial_code: "+63"},
    {name: "Cambodia", code: "KH", dial_code: "+855"},
    {name: "Germany", code: "DE", dial_code: "+49"},
    {name: "France", code: "FR", dial_code: "+33"},
    {name: "Italy", code: "IT", dial_code: "+39"},
    {name: "Spain", code: "ES", dial_code: "+34"},
    {name: "India", code: "IN", dial_code: "+91"},
    {name: "Brazil", code: "BR", dial_code: "+55"},
    {name: "Netherlands", code: "NL", dial_code: "+31"},
    {name: "Russia", code: "RU", dial_code: "+7"},
    {name: "UAE", code: "AE", dial_code: "+971"},
    {name: "Saudi Arabia", code: "SA", dial_code: "+966"},
]

const container = document.getElementById('container');
let optionHTML = '<option value="">Select a country</option>';

for(let i = 0; i < countries.length; i++) {
    let item = countries[i];
    optionHTML += `
        <option value="${item.dial_code}">${item.name} (${item.dial_code})</option>
    `;
}
container.innerHTML = optionHTML;