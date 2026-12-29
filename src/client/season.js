// The date is the one of the visitor. The configurator sets the season itself
{
	const { dataset } = document.documentElement;
	const now = new Date();
	const day = (now.getMonth() + 1) * 100 + now.getDate();
	if (!dataset.season) {
		if (day >= 1001 && day <= 1031) dataset.season = 'halloween';
		if (day >= 1201 || day <= 106) dataset.season = 'christmas';
	}
}
