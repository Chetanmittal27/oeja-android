import { useState, useRef } from 'react';
import { router } from 'expo-router';
import { View, Text, StyleSheet, Dimensions, FlatList, TouchableOpacity, Image } from 'react-native';

const { width } = Dimensions.get('window');

const slides = [
    {
        key: '1',
        title: 'Book Doctors Instantly',
        description: 'Find verified doctors near you and book appointments in seconds.',
        image: require('../../assets/images/onboarding-1.jpg'),
    },
    {
        key: '2',
        title: 'AI Health Assistant',
        description: 'Describe your symptoms to AskDoc and get instant guidance, anytime.',
        image: require('../../assets/images/onboarding-2.jpg'),
    },
    {
        key: '3',
        title: 'Emergency, Handled Fast',
        description: 'One tap connects you to nearby ambulances and emergency responders.',
        image: require('../../assets/images/onboarding-1.jpg'),
    },
];

export default function Onboarding() {
    const [currentIndex, setCurrentIndex] = useState(0);
    const flatListRef = useRef<FlatList>(null);

    const handleNext = () => {
        if (currentIndex < slides.length - 1) {
            const nextIndex = currentIndex + 1;
            setCurrentIndex(nextIndex);
            flatListRef.current?.scrollToOffset({ offset: nextIndex * width, animated: true });
        } else {
            router.replace('/signin');
        }
    };

    const handleSkip = () => {
        router.replace('/signin');
    };

    const onScrollEnd = (e: any) => {
        const index = Math.round(e.nativeEvent.contentOffset.x / width);
        setCurrentIndex(index);
    };

    return (

        <View style={styles.container}>
            <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>

            <FlatList
                ref={flatListRef}
                data={slides}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.key}
                onMomentumScrollEnd={onScrollEnd}
                getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
                renderItem={({ item }) => (
                    <View style={[styles.slide, { width }]}>
                        <Image source={item.image} style={styles.image} resizeMode="contain" />
                        <Text style={styles.title}>{item.title}</Text>
                        <Text style={styles.description}>{item.description}</Text>
                    </View>
                )}
            />

            <View style={styles.dotsContainer}>
                {slides.map((_, index) => (
                    <View
                        key={index}
                        style={[styles.dot, currentIndex === index && styles.activeDot]}
                    />
                ))}
            </View>


            <TouchableOpacity style={styles.button} onPress={handleNext}>
                <Text style={styles.buttonText}>
                    {currentIndex === slides.length - 1 ? 'Get Started' : 'Next'}
                </Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    skipButton: { position: 'absolute', top: 60, right: 20, zIndex: 10 },
    skipText: { fontSize: 16, color: '#888' },
    slide: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 30 },
    image: { width: 250, height: 250, marginBottom: 40 },
    title: { fontSize: 24, fontWeight: '700', textAlign: 'center', marginBottom: 12, color: '#1a1a2e' },
    description: { fontSize: 15, textAlign: 'center', color: '#666', lineHeight: 22 },
    dotsContainer: { flexDirection: 'row', justifyContent: 'center', marginBottom: 20 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ddd', marginHorizontal: 4 },
    activeDot: { width: 24, backgroundColor: '#0047AB' },
    button: {
        backgroundColor: '#0047AB', marginHorizontal: 24, marginBottom: 40,
        paddingVertical: 16, borderRadius: 12, alignItems: 'center',
    },
    buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});